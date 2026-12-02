"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import {
  AlertCircle,
  Loader2,
  UserRound,
  Package,
  ClipboardList,
} from "lucide-react";

import {
  REASONS,
  REASON_LABELS,
  type ReturnReason,
} from "@/lib/constants";

import {
  createRequestSchema,
} from "@/lib/validation";

import type {
  CreateRequestInput,
} from "@/lib/validation";

import { ApiClientError } from "@/lib/api-client";

import type { ReturnRequest } from "@/types";

interface RequestFormProps {
  initialData?: ReturnRequest;
  onSubmit: (input: CreateRequestInput) => Promise<void>;
  submitLabel: string;
  cancelHref: string;
}

interface FormValues {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderId: string;
  itemId: string;
  itemName: string;
  quantity: string;
  reason: ReturnReason | "";
}

type FieldErrors = Record<string, string[]>;

function FormField({
  label,
  name,
  required = false,
  error,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-stone-700"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      {children}

      {error?.map((message, index) => (
        <p
          key={index}
          className="text-xs text-red-600"
          role="alert"
        >
          {message}
        </p>
      ))}
    </div>
  );
}

export default function RequestForm({
  initialData,
  onSubmit,
  submitLabel,
  cancelHref,
}: RequestFormProps) {
  const [values, setValues] = useState<FormValues>({
    customerName: initialData?.customerName ?? "",
    customerEmail: initialData?.customerEmail ?? "",
    customerPhone: initialData?.customerPhone ?? "",
    orderId: initialData?.orderId ?? "",
    itemId: initialData?.itemId ?? "",
    itemName: initialData?.itemName ?? "",
    quantity: String(initialData?.quantity ?? 1),
    reason: initialData?.reason ?? "",
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends keyof FormValues>(
    name: K,
    value: FormValues[K]
  ) {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });

    setError(null);
  }

  function inputClass(name: string) {
    return `form-control ${
      errors[name]?.length
        ? "border-red-400"
        : ""
    }`;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError(null);
    setErrors({});

    const result = createRequestSchema.safeParse({
      ...values,
      quantity: Number(values.quantity),
    });

    if (!result.success) {
      const fieldErrors: FieldErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path.join(".") || "_form";

        (fieldErrors[field] ??= []).push(issue.message);
      }

      setErrors(fieldErrors);
      setError("Please correct the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit(result.data);
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        setError(error.message);

        if (error.details) {
          setErrors(error.details);
        }
      } else {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to save the request. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-medium">
              Unable to save request
            </p>

            <p className="mt-1">{error}</p>

            {errors._form?.map((message, index) => (
              <p key={index} className="mt-1">
                {message}
              </p>
            ))}
          </div>
        </div>
      )}

      <fieldset disabled={submitting} className="space-y-5">
        {/* Customer information */}
        <section className="surface p-5 sm:p-7">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <UserRound size={19} strokeWidth={1.7} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-stone-900">
                Customer information
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                Contact details for the customer raising the return.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Full name"
              name="customerName"
              required
              error={errors.customerName}
            >
              <input
                id="customerName"
                autoComplete="name"
                value={values.customerName}
                onChange={(event) =>
                  updateField("customerName", event.target.value)
                }
                placeholder="e.g. Aarav Sharma"
                maxLength={150}
                className={inputClass("customerName")}
                aria-invalid={Boolean(errors.customerName)}
                required
              />
            </FormField>

            <FormField
              label="Email address"
              name="customerEmail"
              required
              error={errors.customerEmail}
            >
              <input
                id="customerEmail"
                type="email"
                autoComplete="email"
                value={values.customerEmail}
                onChange={(event) =>
                  updateField("customerEmail", event.target.value)
                }
                placeholder="customer@example.com"
                maxLength={254}
                className={inputClass("customerEmail")}
                aria-invalid={Boolean(errors.customerEmail)}
                required
              />
            </FormField>

            <FormField
              label="Phone number (optional)"
              name="customerPhone"
              error={errors.customerPhone}
            >
              <input
                id="customerPhone"
                type="tel"
                autoComplete="tel"
                value={values.customerPhone}
                onChange={(event) =>
                  updateField("customerPhone", event.target.value)
                }
                placeholder="+91 98765 43210"
                maxLength={30}
                className={inputClass("customerPhone")}
                aria-invalid={Boolean(errors.customerPhone)}
              />
            </FormField>
          </div>
        </section>

        {/* Order and product information */}
        <section className="surface p-5 sm:p-7">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <Package size={19} strokeWidth={1.7} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-stone-900">
                Order and item details
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                Identify the purchased item being returned.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Order ID"
              name="orderId"
              required
              error={errors.orderId}
            >
              <input
                id="orderId"
                value={values.orderId}
                onChange={(event) =>
                  updateField("orderId", event.target.value)
                }
                placeholder="ORD-1001"
                maxLength={100}
                className={inputClass("orderId")}
                aria-invalid={Boolean(errors.orderId)}
                required
              />
            </FormField>

            <FormField
              label="Item ID / SKU"
              name="itemId"
              required
              error={errors.itemId}
            >
              <input
                id="itemId"
                value={values.itemId}
                onChange={(event) =>
                  updateField("itemId", event.target.value)
                }
                placeholder="SKU-001"
                maxLength={100}
                className={inputClass("itemId")}
                aria-invalid={Boolean(errors.itemId)}
                required
              />
            </FormField>

            <FormField
              label="Item name"
              name="itemName"
              required
              error={errors.itemName}
            >
              <input
                id="itemName"
                value={values.itemName}
                onChange={(event) =>
                  updateField("itemName", event.target.value)
                }
                placeholder="e.g. Running Shoes"
                maxLength={200}
                className={inputClass("itemName")}
                aria-invalid={Boolean(errors.itemName)}
                required
              />
            </FormField>

            <FormField
              label="Quantity"
              name="quantity"
              required
              error={errors.quantity}
            >
              <input
                id="quantity"
                type="number"
                min={1}
                step={1}
                value={values.quantity}
                onChange={(event) =>
                  updateField("quantity", event.target.value)
                }
                className={inputClass("quantity")}
                aria-invalid={Boolean(errors.quantity)}
                required
              />
            </FormField>
          </div>
        </section>

        {/* Return reason */}
        <section className="surface p-5 sm:p-7">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <ClipboardList size={19} strokeWidth={1.7} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-stone-900">
                Return reason
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                Select why the customer is returning the item.
              </p>
            </div>
          </div>

          <FormField
            label="Reason"
            name="reason"
            required
            error={errors.reason}
          >
            <select
              id="reason"
              value={values.reason}
              onChange={(event) =>
                updateField(
                  "reason",
                  event.target.value as ReturnReason | ""
                )
              }
              className={inputClass("reason")}
              aria-invalid={Boolean(errors.reason)}
              required
            >
              <option value="">Select a return reason</option>

              {REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REASON_LABELS[reason]}
                </option>
              ))}
            </select>
          </FormField>
        </section>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-4 py-2">
        <p className="text-xs text-stone-500">
          Fields marked with * are required.
        </p>

        <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
          <Link
            href={cancelHref}
            className="secondary-button min-h-10.5 flex-1 sm:flex-none"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="primary-button min-h-10.5 flex-1 sm:flex-none"
          >
            {submitting && (
              <Loader2 size={16} className="animate-spin" />
            )}

            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}