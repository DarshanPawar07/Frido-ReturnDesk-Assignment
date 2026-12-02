import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  pgSequence,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  timestamp,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

// Request lifecycle
export const statusEnum = pgEnum("request_status", [
  "OPEN",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
]);

// Return reasons
export const reasonEnum = pgEnum("return_reason", [
  "DAMAGED",
  "WRONG_ITEM",
  "SIZE_ISSUE",
  "NOT_AS_DESCRIBED",
  "CHANGED_MIND",
]);

// Resolution options
export const resolutionEnum = pgEnum("return_resolution", [
  "REFUND",
  "REPLACEMENT",
  "STORE_CREDIT",
]);

// Safe reference number generation
export const returnReferenceSequence = pgSequence(
  "return_reference_seq",
  {
    startWith: 1,
    increment: 1,
    cycle: false,
  }
);

// Return requests table
export const returnRequests = pgTable(
  "return_requests",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    reference: varchar("reference", {
      length: 40,
    })
      .notNull()
      .unique()
      .default(
        sql`'RD-' ||
        to_char(now() AT TIME ZONE 'UTC', 'YYYY') ||
        '-' ||
        to_char(
          nextval('return_reference_seq'),
          'FM9999999999999900000'
        )`
      ),

    customerName: varchar("customer_name", {
      length: 150,
    }).notNull(),

    customerEmail: varchar("customer_email", {
      length: 254,
    }).notNull(),

    customerPhone: varchar("customer_phone", {
      length: 30,
    }),

    orderId: varchar("order_id", {
      length: 100,
    }).notNull(),

    itemId: varchar("item_id", {
      length: 100,
    }).notNull(),

    itemName: varchar("item_name", {
      length: 200,
    }).notNull(),

    quantity: integer("quantity").notNull(),

    reason: reasonEnum("reason").notNull(),

    status: statusEnum("status")
      .default("OPEN")
      .notNull(),

    resolution: resolutionEnum("resolution"),

    refundAmount: numeric("refund_amount", {
      precision: 12,
      scale: 2,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    deletedAt: timestamp("deleted_at", {
      withTimezone: true,
    }),
  },

  (table) => [
    // Prevent duplicate live requests
    uniqueIndex("unique_live_request")
      .on(table.orderId, table.itemId)
      .where(
        sql`${table.status} NOT IN (
          'REJECTED', 'COMPLETED'
        )
        AND ${table.deletedAt} IS NULL`
      ),

    // Support date sorting and pagination
    index("requests_created_at_idx")
      .on(table.createdAt, table.id)
      .where(sql`${table.deletedAt} IS NULL`),

    // Support status filtering
    index("requests_status_idx")
      .on(table.status, table.createdAt, table.id)
      .where(sql`${table.deletedAt} IS NULL`),

    // Support reason filtering
    index("requests_reason_idx")
      .on(table.reason, table.createdAt, table.id)
      .where(sql`${table.deletedAt} IS NULL`),

    // Support customer name sorting
    index("requests_customer_name_idx")
      .on(table.customerName, table.id)
      .where(sql`${table.deletedAt} IS NULL`),

    // Support order lookup
    index("requests_order_id_idx")
      .on(table.orderId)
      .where(sql`${table.deletedAt} IS NULL`),

    // Quantity must be positive
    check(
      "positive_quantity",
      sql`${table.quantity} > 0`
    ),

    // Prevent empty required fields
    check(
      "non_empty_request_fields",
      sql`
        length(trim(${table.customerName})) > 0
        AND length(trim(${table.customerEmail})) > 0
        AND length(trim(${table.orderId})) > 0
        AND length(trim(${table.itemId})) > 0
        AND length(trim(${table.itemName})) > 0
      `
    ),

    // Order and item IDs must be normalized
    check(
      "normalized_request_identifiers",
      sql`
        ${table.orderId} = upper(trim(${table.orderId}))
        AND ${table.itemId} = upper(trim(${table.itemId}))
      `
    ),

    // Approved and completed requests need a resolution
    check(
      "valid_resolution",
      sql`(
        ${table.status} IN ('APPROVED', 'COMPLETED')
        AND ${table.resolution} IS NOT NULL
      ) OR (
        ${table.status} IN (
          'OPEN', 'IN_REVIEW', 'REJECTED'
        )
        AND ${table.resolution} IS NULL
      )`
    ),

    // Refund amount is required only for refunds
    check(
      "valid_refund_amount",
      sql`(
        ${table.resolution} IS NOT DISTINCT FROM 'REFUND'
        AND ${table.refundAmount} IS NOT NULL
        AND ${table.refundAmount} > 0
        AND ${table.refundAmount} <> 'NaN'::numeric
      ) OR (
        ${table.resolution} IS DISTINCT FROM 'REFUND'
        AND ${table.refundAmount} IS NULL
      )`
    ),

    // Only Open or Rejected requests can be removed
    check(
      "valid_soft_delete",
      sql`${table.deletedAt} IS NULL
      OR ${table.status} IN ('OPEN', 'REJECTED')`
    ),
  ]
);

// Permanent request notes
export const requestNotes = pgTable(
  "request_notes",
  {
    id: integer("id")
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    requestId: uuid("request_id")
      .notNull()
      .references(() => returnRequests.id, {
        onDelete: "restrict",
      }),

    content: text("content").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },

  (table) => [
    // Retrieve notes in chronological order
    index("notes_request_created_idx").on(
      table.requestId,
      table.createdAt,
      table.id
    ),

    // Prevent empty notes
    check(
      "non_empty_note",
      sql`length(trim(${table.content})) > 0`
    ),
  ]
);

// Automatically inferred TypeScript types
export type ReturnRequest =
  typeof returnRequests.$inferSelect;

export type NewReturnRequest =
  typeof returnRequests.$inferInsert;

export type RequestNote =
  typeof requestNotes.$inferSelect;