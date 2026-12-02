import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ErrorDetails =
  | Record<string, string[]>
  | null;

export type ErrorCode =
  | "INVALID_JSON"
  | "INVALID_ID"
  | "INVALID_QUERY"
  | "VALIDATION_ERROR"
  | "REQUEST_NOT_FOUND"
  | "INVALID_TRANSITION"
  | "DUPLICATE_REQUEST"
  | "REQUEST_LOCKED"
  | "REMOVAL_NOT_ALLOWED"
  | "RESOLUTION_REQUIRED"
  | "INVALID_REFUND_AMOUNT"
  | "REFUND_NOT_ALLOWED"
  | "DATABASE_CONSTRAINT"
  | "DATABASE_UNAVAILABLE"
  | "METHOD_NOT_ALLOWED"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details: ErrorDetails = null
  ) {
    super(message);

    this.name = "AppError";
  }
}

// Standard JSON error response
export function errorResponse(
  status: number,
  code: ErrorCode,
  message: string,
  details: ErrorDetails = null
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  );
}

// Convert Zod errors into readable field errors
export function formatValidationErrors(
  error: ZodError
): Record<string, string[]> {
  const details: Record<string, string[]> =
    Object.create(null);

  for (const issue of error.issues) {
    const field =
      issue.path.length > 0
        ? issue.path.map(String).join(".")
        : "_form";

    if (!details[field]) {
      details[field] = [];
    }

    details[field].push(issue.message);
  }

  return details;
}

// Read JSON safely
export async function readJson(
  request: Request
): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(
      400,
      "INVALID_JSON",
      "Request body must contain valid JSON."
    );
  }
}

type PostgresError = {
  code: string;
  constraint?: string;
};

type ErrorCandidate = {
  code?: unknown;
  constraint?: unknown;
  cause?: unknown;
  errors?: unknown;
};

// Node.js network and DNS error codes
const NETWORK_ERROR_CODES = new Set([
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ECONNRESET",
  "ECONNABORTED",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
]);

// PostgreSQL database availability error codes
const DATABASE_ERROR_CODES = new Set([
  "57P01",
  "57P02",
  "57P03",
  "53300",
]);

// Inspect direct, wrapped and aggregate errors.
// Drizzle and database drivers can wrap underlying errors.
function getErrorCandidates(
  error: unknown
): ErrorCandidate[] {
  const candidates: ErrorCandidate[] = [];
  const pending: unknown[] = [error];
  const visited = new Set<unknown>();

  while (pending.length > 0) {
    const current = pending.pop();

    if (
      typeof current !== "object" ||
      current === null ||
      visited.has(current)
    ) {
      continue;
    }

    visited.add(current);

    const candidate = current as ErrorCandidate;

    candidates.push(candidate);

    if (candidate.cause !== undefined) {
      pending.push(candidate.cause);
    }

    if (Array.isArray(candidate.errors)) {
      pending.push(...candidate.errors);
    }
  }

  return candidates;
}

// Detect temporary database connectivity failures
function isDatabaseUnavailable(
  error: unknown
): boolean {
  return getErrorCandidates(error).some((candidate) => {
    if (typeof candidate.code !== "string") {
      return false;
    }

    return (
      NETWORK_ERROR_CODES.has(candidate.code) ||
      DATABASE_ERROR_CODES.has(candidate.code) ||
      /^08[0-9A-Z]{3}$/.test(candidate.code)
    );
  });
}

// Find PostgreSQL errors, including errors wrapped by Drizzle
function getPostgresError(
  error: unknown
): PostgresError | null {
  for (const candidate of getErrorCandidates(error)) {
    if (
      typeof candidate.code === "string" &&
      /^[0-9A-Z]{5}$/.test(candidate.code)
    ) {
      return {
        code: candidate.code,
        constraint:
          typeof candidate.constraint === "string"
            ? candidate.constraint
            : undefined,
      };
    }
  }

  return null;
}

// Centralized API error handler
export function handleApiError(error: unknown) {
  // Expected application errors
  if (error instanceof AppError) {
    return errorResponse(
      error.status,
      error.code,
      error.message,
      error.details
    );
  }

  // Zod validation errors
  if (error instanceof ZodError) {
    return errorResponse(
      422,
      "VALIDATION_ERROR",
      "Please correct the invalid fields.",
      formatValidationErrors(error)
    );
  }

  // Database connectivity and availability errors
  if (isDatabaseUnavailable(error)) {
    const codes = getErrorCandidates(error)
      .map((candidate) => candidate.code)
      .filter((code): code is string =>
        typeof code === "string"
      );

    // Log error codes without exposing connection credentials.
    console.warn(
      "Database temporarily unavailable:",
      codes.join(", ")
    );

    return errorResponse(
      503,
      "DATABASE_UNAVAILABLE",
      "The database is temporarily unavailable. Please try again."
    );
  }

  // PostgreSQL constraint errors
  const pgError = getPostgresError(error);

  if (pgError) {
    // Partial unique index violation
    if (
      pgError.code === "23505" &&
      pgError.constraint === "unique_live_request"
    ) {
      return errorResponse(
        409,
        "DUPLICATE_REQUEST",
        "A live return request already exists for this order and item."
      );
    }

    // CHECK constraint violation
    if (pgError.code === "23514") {
      switch (pgError.constraint) {
        case "valid_resolution":
          return errorResponse(
            422,
            "RESOLUTION_REQUIRED",
            "The request has an invalid or missing resolution."
          );

        case "valid_refund_amount":
          return errorResponse(
            422,
            "INVALID_REFUND_AMOUNT",
            "Refund amount does not match the selected resolution."
          );

        case "valid_soft_delete":
          return errorResponse(
            409,
            "REMOVAL_NOT_ALLOWED",
            "Only Open or Rejected requests can be removed."
          );

        case "positive_quantity":
          return errorResponse(
            422,
            "VALIDATION_ERROR",
            "Quantity must be greater than zero."
          );

        case "non_empty_note":
          return errorResponse(
            422,
            "VALIDATION_ERROR",
            "Note cannot be empty."
          );

        default:
          return errorResponse(
            422,
            "DATABASE_CONSTRAINT",
            "The provided data violates a database constraint."
          );
      }
    }

    // Foreign key violation
    if (
      pgError.code === "23503" &&
      pgError.constraint ===
        "request_notes_request_id_return_requests_id_fk"
    ) {
      return errorResponse(
        404,
        "REQUEST_NOT_FOUND",
        "Return request was not found."
      );
    }

    // Invalid or out-of-range database values
    if (
      ["22001", "22003", "22P02"].includes(pgError.code)
    ) {
      return errorResponse(
        422,
        "VALIDATION_ERROR",
        "One or more provided values are invalid."
      );
    }
  }

  // Unexpected server errors
  console.error("Unexpected API error:", error);

  return errorResponse(
    500,
    "INTERNAL_ERROR",
    "An unexpected server error occurred."
  );
}