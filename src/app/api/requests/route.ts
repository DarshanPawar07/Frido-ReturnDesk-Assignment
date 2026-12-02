import { NextRequest, NextResponse } from "next/server";

import {
  listRequests,
  createRequest,
} from "@/services/request.service";

import {
  listRequestsSchema,
  createRequestSchema,
} from "@/lib/validation";

import {
  AppError,
  readJson,
  handleApiError,
  formatValidationErrors,
} from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/requests
export async function GET(request: NextRequest) {
  try {
    const query = Object.fromEntries(
      request.nextUrl.searchParams.entries()
    );

    const result = listRequestsSchema.safeParse(query);

    if (!result.success) {
      throw new AppError(
        400,
        "INVALID_QUERY",
        "Invalid search, filter or pagination parameters.",
        formatValidationErrors(result.error)
      );
    }

    const response = await listRequests(result.data);

    return NextResponse.json(response, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/requests
export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);

    const input = createRequestSchema.parse(body);

    const created = await createRequest(input);

    return NextResponse.json(
      {
        data: created,
      },
      {
        status: 201,
        headers: {
          Location: `/api/requests/${created.id}`,
        },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}