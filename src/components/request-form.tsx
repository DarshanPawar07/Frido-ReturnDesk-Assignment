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
  type CreateRequestInput,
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
    <div className="w-full min-w-0 max-w-full space-y-2">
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

      {error && error.length > 0 && (
        <div
          id={`${name}-error`}
          className="min-w-0 space-y-1"
          role="alert"
        >
          {error.map((message, index) => (
            <p
              key={index}
              className="text-xs leading-relaxed text-red-600 [overflow-wrap:anywhere]"
            >
              {message}
            </p>
          ))}
        </div>
      )}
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
    return `form-control w-full min-w-0 max-w-full ${
      errors[name]?.length
        ? "border-red-400"
        : ""
    }`;
  }

  function focusInvalidField(fieldErrors: FieldErrors) {
    const firstField = Object.keys(fieldErrors).find(
      (field) => field !== "_form"
    );

    if (!firstField) return;

    requestAnimationFrame(() => {
      const element = document.getElementById(firstField);

      if (element instanceof HTMLElement) {
        element.focus({ preventScroll: true });

        element.scrollIntoView({
          behavior: "auto",
          block: "center",
          inline: "nearest",
        });
      }
    });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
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

        const message =
          field === "reason" && !values.reason
            ? "Please select a return reason."
            : issue.message;

        (fieldErrors[field] ??= []).push(message);
      }

      setErrors(fieldErrors);
      setError("Please correct the highlighted fields.");

      focusInvalidField(fieldErrors);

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
          focusInvalidField(error.details);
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
      className="w-full min-w-0 max-w-full space-y-5"
    >
      {error && (
        <div
          role="alert"
          className="flex w-full min-w-0 max-w-full items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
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

      <fieldset
        disabled={submitting}
        className="m-0 w-full min-w-0 max-w-full space-y-5 border-0 p-0"
      >
        {/* Customer information */}
        <section className="surface w-full min-w-0 max-w-full p-4 sm:p-7">
          <div className="mb-6 flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <UserRound
                size={19}
                strokeWidth={1.7}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-stone-900">
                Customer information
              </h2>

              <p className="mt-1 break-words text-sm text-stone-500">
                Contact details for the customer raising the return.
              </p>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField
              label="Full name"
              name="customerName"
              required
              error={errors.customerName}
            >
              <input
                id="customerName"
                name="customerName"
                autoComplete="name"
                value={values.customerName}
                onChange={(event) =>
                  updateField(
                    "customerName",
                    event.target.value
                  )
                }
                placeholder="e.g. Aarav Sharma"
                maxLength={150}
                className={inputClass("customerName")}
                aria-invalid={Boolean(errors.customerName)}
                aria-describedby={
                  errors.customerName
                    ? "customerName-error"
                    : undefined
                }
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
                name="customerEmail"
                type="email"
                autoComplete="email"
                value={values.customerEmail}
                onChange={(event) =>
                  updateField(
                    "customerEmail",
                    event.target.value
                  )
                }
                placeholder="customer@example.com"
                maxLength={254}
                className={inputClass("customerEmail")}
                aria-invalid={Boolean(errors.customerEmail)}
                aria-describedby={
                  errors.customerEmail
                    ? "customerEmail-error"
                    : undefined
                }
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
                name="customerPhone"
                type="tel"
                autoComplete="tel"
                value={values.customerPhone}
                onChange={(event) =>
                  updateField(
                    "customerPhone",
                    event.target.value
                  )
                }
                placeholder="+91 98765 43210"
                maxLength={30}
                className={inputClass("customerPhone")}
                aria-invalid={Boolean(errors.customerPhone)}
                aria-describedby={
                  errors.customerPhone
                    ? "customerPhone-error"
                    : undefined
                }
              />
            </FormField>
          </div>
        </section>

        {/* Order and product information */}
        <section className="surface w-full min-w-0 max-w-full p-4 sm:p-7">
          <div className="mb-6 flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <Package
                size={19}
                strokeWidth={1.7}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-stone-900">
                Order and item details
              </h2>

              <p className="mt-1 break-words text-sm text-stone-500">
                Identify the purchased item being returned.
              </p>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField
              label="Order ID"
              name="orderId"
              required
              error={errors.orderId}
            >
              <input
                id="orderId"
                name="orderId"
                value={values.orderId}
                onChange={(event) =>
                  updateField(
                    "orderId",
                    event.target.value
                  )
                }
                placeholder="ORD-1001"
                maxLength={100}
                className={inputClass("orderId")}
                aria-invalid={Boolean(errors.orderId)}
                aria-describedby={
                  errors.orderId
                    ? "orderId-error"
                    : undefined
                }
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
                name="itemId"
                value={values.itemId}
                onChange={(event) =>
                  updateField(
                    "itemId",
                    event.target.value
                  )
                }
                placeholder="SKU-001"
                maxLength={100}
                className={inputClass("itemId")}
                aria-invalid={Boolean(errors.itemId)}
                aria-describedby={
                  errors.itemId
                    ? "itemId-error"
                    : undefined
                }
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
                name="itemName"
                value={values.itemName}
                onChange={(event) =>
                  updateField(
                    "itemName",
                    event.target.value
                  )
                }
                placeholder="e.g. Running Shoes"
                maxLength={200}
                className={inputClass("itemName")}
                aria-invalid={Boolean(errors.itemName)}
                aria-describedby={
                  errors.itemName
                    ? "itemName-error"
                    : undefined
                }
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
                name="quantity"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={values.quantity}
                onChange={(event) =>
                  updateField(
                    "quantity",
                    event.target.value
                  )
                }
                className={inputClass("quantity")}
                aria-invalid={Boolean(errors.quantity)}
                aria-describedby={
                  errors.quantity
                    ? "quantity-error"
                    : undefined
                }
                required
              />
            </FormField>
          </div>
        </section>

        {/* Return reason */}
        <section className="surface w-full min-w-0 max-w-full p-4 sm:p-7">
          <div className="mb-6 flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
              <ClipboardList
                size={19}
                strokeWidth={1.7}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-stone-900">
                Return reason
              </h2>

              <p className="mt-1 break-words text-sm text-stone-500">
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
              name="reason"
              value={values.reason}
              onChange={(event) =>
                updateField(
                  "reason",
                  event.target.value as ReturnReason | ""
                )
              }
              className={inputClass("reason")}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={
                errors.reason
                  ? "reason-error"
                  : undefined
              }
              required
            >
              <option value="">
                Select a return reason
              </option>

              {REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REASON_LABELS[reason]}
                </option>
              ))}
            </select>
          </FormField>
        </section>
      </fieldset>

      {/* Form actions */}
      <div className="flex w-full min-w-0 flex-col gap-4 py-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-stone-500">
          Fields marked with * are required.
        </p>

        <div className="grid w-full min-w-0 grid-cols-2 gap-3 sm:flex sm:w-auto">
          <Link
            href={cancelHref}
            className="secondary-button min-h-10.5 min-w-0"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="primary-button min-h-10.5 min-w-0"
          >
            {submitting && (
              <Loader2
                size={16}
                className="shrink-0 animate-spin"
              />
            )}

            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}