import "dotenv/config";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { and, eq, inArray } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { returnRequests, requestNotes } from "./schema";

import {
  STATUSES,
  REASONS,
  RESOLUTIONS,
  type RequestStatus,
  type Resolution,
} from "../lib/constants";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured.");
}

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 10000,
});

const db = drizzle(pool);

const customers = [
  { name: "Aarav Sharma", email: "aarav@example.com" },
  { name: "Priya Patel", email: "priya@example.com" },
  { name: "Rohan Deshmukh", email: "rohan@example.com" },
  { name: "Sneha Joshi", email: "sneha@example.com" },
  { name: "Aditya Mehta", email: "aditya@example.com" },
  { name: "Neha Singh", email: "neha@example.com" },
  { name: "Rahul Verma", email: "rahul@example.com" },
  { name: "Ananya Gupta", email: "ananya@example.com" },
  { name: "Vikram Rao", email: "vikram@example.com" },
  { name: "Isha Kulkarni", email: "isha@example.com" },
];

const products = [
  { id: "SKU-001", name: "Running Shoes", price: 249900 },
  { id: "SKU-002", name: "Cotton T-Shirt", price: 79900 },
  { id: "SKU-003", name: "Wireless Headphones", price: 199900 },
  { id: "SKU-004", name: "Travel Backpack", price: 149900 },
  { id: "SKU-005", name: "Memory Foam Pillow", price: 129900 },
  { id: "SKU-006", name: "Denim Jacket", price: 219900 },
  { id: "SKU-007", name: "Water Bottle", price: 59900 },
  { id: "SKU-008", name: "Yoga Mat", price: 99900 },
];

const reasonNotes = {
  DAMAGED:
    "Customer reported that the product arrived damaged.",
  WRONG_ITEM:
    "Customer received an item different from the order.",
  SIZE_ISSUE:
    "Customer reported that the selected size does not fit.",
  NOT_AS_DESCRIBED:
    "Customer stated that the product differs from its description.",
  CHANGED_MIND:
    "Customer no longer requires the purchased item.",
};

function getResolution(
  status: RequestStatus,
  index: number
): Resolution | null {
  if (status !== "APPROVED" && status !== "COMPLETED") {
    return null;
  }

  return RESOLUTIONS[index % RESOLUTIONS.length];
}

function formatAmount(minorUnits: number): string {
  const whole = Math.floor(minorUnits / 100);
  const fraction = String(minorUnits % 100).padStart(2, "0");

  return `${whole}.${fraction}`;
}

async function seed() {
  const totalRequests = 40;

  const orderIds = Array.from(
    { length: totalRequests },
    (_, index) =>
      `SEED-RD-${String(index + 1).padStart(4, "0")}`
  );

  const now = Date.now();

  const result = await db.transaction(async (tx) => {
    // Prevent concurrent seed executions.
    await tx.execute(
      // PostgreSQL transaction-level advisory lock.
      // Released automatically when the transaction ends.
      sql`SELECT pg_advisory_xact_lock(20260042)`
    );

    const existing = await tx
      .select({
        orderId: returnRequests.orderId,
      })
      .from(returnRequests)
      .where(
        inArray(returnRequests.orderId, orderIds)
      );

    const existingOrders = new Set(
      existing.map((request) => request.orderId)
    );

    let createdRequests = 0;
    let createdNotes = 0;

    for (let index = 0; index < totalRequests; index++) {
      const orderId = orderIds[index];

      // Preserve existing seed requests, including removed ones.
      if (existingOrders.has(orderId)) {
        continue;
      }

      const customer = customers[index % customers.length];
      const product = products[index % products.length];

      const status = STATUSES[index % STATUSES.length];

      const reason =
        REASONS[
          (index + Math.floor(index / STATUSES.length)) %
            REASONS.length
        ];

      const quantity = (index % 3) + 1;

      const resolution = getResolution(status, index);

      const refundAmount =
        resolution === "REFUND"
          ? formatAmount(product.price * quantity)
          : null;

      const createdAt = new Date(
        now - (totalRequests - index) * 86400000
      );

      const updatedAt = new Date(
        createdAt.getTime() + 6 * 3600000
      );

      const [request] = await tx
        .insert(returnRequests)
        .values({
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: null,
          orderId,
          itemId: product.id,
          itemName: product.name,
          quantity,
          reason,
          status,
          resolution,
          refundAmount,
          createdAt,
          updatedAt,
        })
        .returning({
          id: returnRequests.id,
          reference: returnRequests.reference,
        });

      createdRequests++;

      const notes: {
        requestId: string;
        content: string;
        createdAt: Date;
      }[] = [];

      if (index % 2 === 0 || status !== "OPEN") {
        notes.push({
          requestId: request.id,
          content: reasonNotes[reason],
          createdAt: new Date(
            createdAt.getTime() + 30 * 60000
          ),
        });
      }

      if (status !== "OPEN") {
        notes.push({
          requestId: request.id,
          content:
            "Support agent reviewed the order and return request.",
          createdAt: new Date(
            createdAt.getTime() + 3600000
          ),
        });
      }

      if (status === "APPROVED" || status === "COMPLETED") {
        const resolutionNote =
          resolution === "REFUND"
            ? `Approved for a refund of INR ${refundAmount}.`
            : resolution === "REPLACEMENT"
              ? "Approved for a replacement product."
              : "Approved for store credit.";

        notes.push({
          requestId: request.id,
          content: resolutionNote,
          createdAt: new Date(
            createdAt.getTime() + 2 * 3600000
          ),
        });
      }

      if (status === "REJECTED") {
        notes.push({
          requestId: request.id,
          content:
            "Request rejected after reviewing the return eligibility.",
          createdAt: new Date(
            createdAt.getTime() + 2 * 3600000
          ),
        });
      }

      if (status === "COMPLETED") {
        notes.push({
          requestId: request.id,
          content:
            "The approved resolution has been fulfilled. Request closed.",
          createdAt: new Date(
            createdAt.getTime() + 4 * 3600000
          ),
        });
      }

      if (notes.length > 0) {
        await tx.insert(requestNotes).values(notes);
        createdNotes += notes.length;
      }

      console.log(
        `Created ${request.reference}: ${status} / ${reason}`
      );
    }

    return {
      createdRequests,
      createdNotes,
      skippedRequests: totalRequests - createdRequests,
    };
  });

  console.log("\nSeed completed successfully.");
  console.log(`Requests created: ${result.createdRequests}`);
  console.log(`Notes created: ${result.createdNotes}`);
  console.log(`Existing requests skipped: ${result.skippedRequests}`);
}

import { sql } from "drizzle-orm";

seed()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });