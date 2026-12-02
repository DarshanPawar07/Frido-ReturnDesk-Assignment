import {
  and,
  or,
  eq,
  ilike,
  isNull,
  asc,
  desc,
  count,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "../db";
import {
  returnRequests,
  requestNotes,
} from "../db/schema";

import {
  canTransition,
  canEdit,
  canRemove,
  STATUS_LABELS,
} from "../lib/constants";

import { AppError } from "../lib/errors";

import type {
  CreateRequestInput,
  UpdateRequestInput,
  TransitionStatusInput,
  CreateNoteInput,
  ListRequestsInput,
} from "../lib/validation";

type Transaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

// Find and lock a request inside a transaction.
async function getLockedRequest(
  tx: Transaction,
  id: string
) {
  const [request] = await tx
    .select()
    .from(returnRequests)
    .where(
      and(
        eq(returnRequests.id, id),
        isNull(returnRequests.deletedAt)
      )
    )
    .for("update")
    .limit(1);

  if (!request) {
    throw new AppError(
      404,
      "REQUEST_NOT_FOUND",
      "Return request was not found."
    );
  }

  return request;
}

// Escape SQL LIKE wildcard characters.
function escapeSearch(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

// LIST REQUESTS
export async function listRequests(
  input: ListRequestsInput
) {
  const conditions: SQL[] = [
    isNull(returnRequests.deletedAt),
  ];

  // Server-side search
  if (input.search) {
    const pattern = `%${escapeSearch(input.search)}%`;

    conditions.push(
      or(
        ilike(returnRequests.customerName, pattern),
        ilike(returnRequests.customerEmail, pattern),
        ilike(returnRequests.orderId, pattern),
        ilike(returnRequests.reference, pattern)
      )!
    );
  }

  // Server-side status filter
  if (input.status) {
    conditions.push(
      eq(returnRequests.status, input.status)
    );
  }

  // Server-side reason filter
  if (input.reason) {
    conditions.push(
      eq(returnRequests.reason, input.reason)
    );
  }

  const whereClause = and(...conditions);

  // Safe sorting using predefined values
  const sorting = {
    newest: [
      desc(returnRequests.createdAt),
      desc(returnRequests.id),
    ],

    oldest: [
      asc(returnRequests.createdAt),
      asc(returnRequests.id),
    ],

    customer_asc: [
      asc(returnRequests.customerName),
      asc(returnRequests.id),
    ],

    customer_desc: [
      desc(returnRequests.customerName),
      desc(returnRequests.id),
    ],
  };

  const offset = (input.page - 1) * input.limit;

  return db.transaction(
    async (tx) => {
      // Count matching requests
      const [result] = await tx
        .select({
          total: count(),
        })
        .from(returnRequests)
        .where(whereClause);

      // Fetch only the requested page
      const data = await tx
        .select()
        .from(returnRequests)
        .where(whereClause)
        .orderBy(...sorting[input.sort])
        .limit(input.limit)
        .offset(offset);

      const total = result.total;

      return {
        data,
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          totalPages: Math.ceil(total / input.limit),
        },
      };
    },
    {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    }
  );
}

// GET SINGLE REQUEST WITH NOTES
export async function getRequestById(id: string) {
  return db.transaction(
    async (tx) => {
      const [request] = await tx
        .select()
        .from(returnRequests)
        .where(
          and(
            eq(returnRequests.id, id),
            isNull(returnRequests.deletedAt)
          )
        )
        .limit(1);

      if (!request) {
        throw new AppError(
          404,
          "REQUEST_NOT_FOUND",
          "Return request was not found."
        );
      }

      const notes = await tx
        .select()
        .from(requestNotes)
        .where(eq(requestNotes.requestId, id))
        .orderBy(
          asc(requestNotes.createdAt),
          asc(requestNotes.id)
        );

      return {
        ...request,
        notes,
      };
    },
    {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    }
  );
}

// CREATE REQUEST
export async function createRequest(
  input: CreateRequestInput
) {
  const [request] = await db
    .insert(returnRequests)
    .values({
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone ?? null,
      orderId: input.orderId,
      itemId: input.itemId,
      itemName: input.itemName,
      quantity: input.quantity,
      reason: input.reason,
    })
    .returning();

  return request;
}

// UPDATE REQUEST DETAILS
export async function updateRequest(
  id: string,
  input: UpdateRequestInput
) {
  return db.transaction(async (tx) => {
    const existing = await getLockedRequest(tx, id);

    // BUSINESS RULE 4:
    // Decided requests cannot be edited.
    if (!canEdit(existing.status)) {
      throw new AppError(
        409,
        "REQUEST_LOCKED",
        `Request details cannot be edited when the status is ${
          STATUS_LABELS[existing.status]
        }.`
      );
    }

    const [updated] = await tx
      .update(returnRequests)
      .set({
        ...input,
        updatedAt: sql`now()`,
      })
      .where(eq(returnRequests.id, id))
      .returning();

    return updated;
  });
}

// TRANSITION REQUEST STATUS
export async function transitionStatus(
  id: string,
  input: TransitionStatusInput
) {
  return db.transaction(async (tx) => {
    const existing = await getLockedRequest(tx, id);

    // BUSINESS RULE 1:
    // Only legal lifecycle transitions are allowed.
    if (!canTransition(existing.status, input.status)) {
      throw new AppError(
        409,
        "INVALID_TRANSITION",
        `A request cannot move from ${
          STATUS_LABELS[existing.status]
        } to ${STATUS_LABELS[input.status]}.`
      );
    }

    // BUSINESS RULE 2:
    // Approval requires a valid resolution.
    // Resolution and refund input are already validated
    // by the centralized Zod schema.
    const [updated] = await tx
      .update(returnRequests)
      .set({
        status: input.status,

        resolution:
          input.status === "APPROVED"
            ? input.resolution
            : existing.resolution,

        refundAmount:
          input.status === "APPROVED"
            ? input.refundAmount ?? null
            : existing.refundAmount,

        updatedAt: sql`now()`,
      })
      .where(eq(returnRequests.id, id))
      .returning();

    return updated;
  });
}

// ADD PERMANENT NOTE
export async function addNote(
  id: string,
  input: CreateNoteInput
) {
  return db.transaction(async (tx) => {
    await getLockedRequest(tx, id);

    const [note] = await tx
      .insert(requestNotes)
      .values({
        requestId: id,
        content: input.content,
      })
      .returning();

    await tx
      .update(returnRequests)
      .set({
        updatedAt: sql`now()`,
      })
      .where(eq(returnRequests.id, id));

    return note;
  });
}

// SOFT DELETE REQUEST
export async function removeRequest(id: string) {
  return db.transaction(async (tx) => {
    const existing = await getLockedRequest(tx, id);

    // BUSINESS RULE 5:
    // Only Open or Rejected requests can be removed.
    if (!canRemove(existing.status)) {
      throw new AppError(
        409,
        "REMOVAL_NOT_ALLOWED",
        "Only Open or Rejected requests can be removed."
      );
    }

    // Preserve the original record and all notes.
    await tx
      .update(returnRequests)
      .set({
        deletedAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(returnRequests.id, id));
  });
}