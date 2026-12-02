import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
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

export const statusEnum = pgEnum("request_status", [
  "OPEN",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
]);

export const reasonEnum = pgEnum("return_reason", [
  "DAMAGED",
  "WRONG_ITEM",
  "SIZE_ISSUE",
  "NOT_AS_DESCRIBED",
  "CHANGED_MIND",
]);

export const resolutionEnum = pgEnum("return_resolution", [
  "REFUND",
  "REPLACEMENT",
  "STORE_CREDIT",
]);

export const returnRequests = pgTable(
  "return_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    reference: varchar("reference", {
      length: 30,
    })
      .notNull()
      .unique(),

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
    index("requests_status_idx").on(table.status),

    index("requests_reason_idx").on(table.reason),

    index("requests_created_at_idx").on(
      table.createdAt
    ),

    uniqueIndex("unique_live_request")
      .on(
        sql`lower(trim(${table.orderId}))`,
        sql`lower(trim(${table.itemName}))`
      )
      .where(
        sql`${table.deletedAt} IS NULL
        AND ${table.status} IN (
          'OPEN', 'IN_REVIEW', 'APPROVED'
        )`
      ),

    check(
      "positive_quantity",
      sql`${table.quantity} > 0`
    ),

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

    check(
      "valid_refund_amount",
      sql`(
        ${table.resolution} IS NOT DISTINCT FROM 'REFUND'
        AND ${table.refundAmount} IS NOT NULL
        AND ${table.refundAmount} > 0
      ) OR (
        ${table.resolution} IS DISTINCT FROM 'REFUND'
        AND ${table.refundAmount} IS NULL
      )`
    ),

    check(
      "valid_soft_delete",
      sql`${table.deletedAt} IS NULL
      OR ${table.status} IN ('OPEN', 'REJECTED')`
    ),
  ]
);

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
    index("notes_request_created_idx").on(
      table.requestId,
      table.createdAt,
      table.id
    ),

    check(
      "non_empty_note",
      sql`length(trim(${table.content})) > 0`
    ),
  ]
);

export type ReturnRequest =
  typeof returnRequests.$inferSelect;

export type NewReturnRequest =
  typeof returnRequests.$inferInsert;

export type RequestNote =
  typeof requestNotes.$inferSelect;