import { z } from "zod";

import {
  STATUSES,
  REASONS,
  RESOLUTIONS,
  SORT_OPTIONS,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from "./constants";

// Validate request UUID
export const requestIdSchema = z
  .string()
  .uuid("Invalid request ID.");

// Normalize order and item identifiers
const identifierSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required.")
  .max(100, "Identifier cannot exceed 100 characters.")
  .transform((value) => value.toUpperCase())
  .pipe(z.string().max(100));

// Shared editable request fields
const requestFields = {
  customerName: z
    .string()
    .trim()
    .min(1, "Customer name is required.")
    .max(150, "Customer name is too long."),

  customerEmail: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .email("Enter a valid email address.")
    .transform((value) => value.toLowerCase()),

  customerPhone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .transform((value) => value || null)
    .nullable()
    .optional(),

  orderId: identifierSchema,

  itemId: identifierSchema,

  itemName: z
    .string()
    .trim()
    .min(1, "Item name is required.")
    .max(200, "Item name is too long."),

  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be greater than zero.")
    .max(2147483647, "Quantity is too large."),

  reason: z.enum(REASONS),
};

// Create request
export const createRequestSchema = z
  .object(requestFields)
  .strict();

// Edit request
export const updateRequestSchema = createRequestSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one field to update.",
    }
  );

// Refund amount as an exact decimal string
const refundAmountSchema = z
  .string()
  .trim()
  .regex(
    /^\d{1,10}(\.\d{1,2})?$/,
    "Enter a valid amount with up to two decimal places."
  )
  .refine(
    (value) => /[1-9]/.test(value),
    {
      message: "Refund amount must be greater than zero.",
    }
  );

// Status transition validation
export const transitionStatusSchema = z
  .object({
    status: z.enum(STATUSES),

    resolution: z.enum(RESOLUTIONS).optional(),

    refundAmount: refundAmountSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    // Approval requires a resolution
    if (data.status === "APPROVED") {
      if (!data.resolution) {
        ctx.addIssue({
          code: "custom",
          path: ["resolution"],
          message: "Approval requires a resolution.",
        });
      }

      // Refund requires a positive amount
      if (
        data.resolution === "REFUND" &&
        data.refundAmount === undefined
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["refundAmount"],
          message: "Refund amount is required.",
        });
      }

      // Non-refund resolutions cannot have an amount
      if (
        data.resolution &&
        data.resolution !== "REFUND" &&
        data.refundAmount !== undefined
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["refundAmount"],
          message:
            "Refund amount is only allowed for Refund resolution.",
        });
      }

      return;
    }

    // Resolution can only be assigned during approval
    if (data.resolution !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["resolution"],
        message:
          "Resolution can only be assigned during approval.",
      });
    }

    if (data.refundAmount !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["refundAmount"],
        message:
          "Refund amount can only be assigned during approval.",
      });
    }
  });

// Add permanent note
export const createNoteSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Note cannot be empty.")
      .max(5000, "Note cannot exceed 5000 characters."),
  })
  .strict();

// Validate positive integer query parameters
const positiveIntegerQuery = z
  .string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer.")
  .transform(Number)
  .pipe(
    z
      .number()
      .int()
      .min(1)
      .max(2147483647)
  );

// Search, filtering, sorting and pagination
export const listRequestsSchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(200, "Search text is too long.")
      .default(""),

    status: z.enum(STATUSES).optional(),

    reason: z.enum(REASONS).optional(),

    sort: z
      .enum(SORT_OPTIONS)
      .default("newest"),

    page: positiveIntegerQuery
      .optional()
      .transform((value) => value ?? 1),

    limit: positiveIntegerQuery
      .optional()
      .transform((value) => value ?? DEFAULT_PAGE_SIZE)
      .pipe(z.number().max(MAX_PAGE_SIZE)),
  })
  .strict();

// Inferred TypeScript types
export type CreateRequestInput = z.infer<
  typeof createRequestSchema
>;

export type UpdateRequestInput = z.infer<
  typeof updateRequestSchema
>;

export type TransitionStatusInput = z.infer<
  typeof transitionStatusSchema
>;

export type CreateNoteInput = z.infer<
  typeof createNoteSchema
>;

export type ListRequestsInput = z.infer<
  typeof listRequestsSchema
>;