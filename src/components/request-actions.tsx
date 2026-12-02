"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
  AlertCircle,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";

import {
  ALLOWED_TRANSITIONS,
  STATUS_LABELS,
  RESOLUTIONS,
  RESOLUTION_LABELS,
  canRemove,
  type RequestStatus,
  type Resolution,
} from "@/lib/constants";

import {
  changeRequestStatus,
  deleteReturnRequest,
  ApiClientError,
} from "@/lib/api-client";

import {
  transitionStatusSchema,
} from "@/lib/validation";

import type { RequestDetails } from "@/types";

interface RequestActionsProps {
  request: RequestDetails;
  onUpdated: () => void;
}

type PendingAction = RequestStatus | "REMOVE" | null;

const ACTION_LABELS: Record<RequestStatus, string> = {
  OPEN: "Open request",
  IN_REVIEW: "Start review",
  APPROVED: "Approve request",
  REJECTED: "Reject request",
  COMPLETED: "Mark as completed",
};

const ACTION_DESCRIPTIONS: Record<RequestStatus, string> = {
  OPEN: "Open this return request.",
  IN_REVIEW: "Move this request into review.",
  APPROVED: "Choose how the customer will be compensated.",
  REJECTED: "Reject this return request. This decision is final.",
  COMPLETED: "Confirm that the approved resolution has been fulfilled.",
};

export default function RequestActions({
  request,
  onUpdated,
}: RequestActionsProps) {
  const router = useRouter();

  const [action, setAction] =
    useState<PendingAction>(null);

  const [resolution, setResolution] =
    useState<Resolution | "">("");

  const [refundAmount, setRefundAmount] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [fieldErrors, setFieldErrors] =
    useState<Record<string, string[]>>({});

  const transitions =
    ALLOWED_TRANSITIONS[request.status];

  const removable = canRemove(request.status);

  function selectAction(nextAction: PendingAction) {
    setAction(nextAction);
    setResolution("");
    setRefundAmount("");
    setError(null);
    setFieldErrors({});
  }

  async function handleConfirm(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!action || submitting) return;

    setError(null);
    setFieldErrors({});

    if (action === "REMOVE") {
      setSubmitting(true);

      try {
        await deleteReturnRequest(request.id);

        router.replace("/");
      } catch (error: unknown) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to remove request."
        );
      } finally {
        setSubmitting(false);
      }

      return;
    }

    const result = transitionStatusSchema.safeParse({
      status: action,

      ...(action === "APPROVED"
        ? {
            resolution: resolution || undefined,

            ...(resolution === "REFUND"
              ? { refundAmount }
              : {}),
          }
        : {}),
    });

    if (!result.success) {
      const errors: Record<string, string[]> = {};

      for (const issue of result.error.issues) {
        const field = issue.path.join(".") || "_form";

        (errors[field] ??= []).push(issue.message);
      }

      setFieldErrors(errors);
      setError("Please correct the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      await changeRequestStatus(
        request.id,
        result.data
      );

      selectAction(null);
      onUpdated();
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update the request."
      );

      if (
        error instanceof ApiClientError &&
        error.details
      ) {
        setFieldErrors(error.details);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="surface p-5">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
          <ShieldCheck size={19} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Request actions
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-stone-500">
            Manage the request lifecycle.
          </p>
        </div>
      </div>

      {action === null ? (
        <div className="space-y-3">
          {transitions.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => selectAction(status)}
              className={
                status === "REJECTED"
                  ? "secondary-button w-full justify-start border-red-200 text-red-700 hover:bg-red-50"
                  : "primary-button w-full justify-start"
              }
            >
              {status === "APPROVED" ||
              status === "COMPLETED" ? (
                <CheckCircle2 size={16} />
              ) : status === "REJECTED" ? (
                <XCircle size={16} />
              ) : (
                <ArrowRight size={16} />
              )}

              {ACTION_LABELS[status]}
            </button>
          ))}

          {transitions.length === 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
              <LockKeyhole
                size={16}
                className="mt-0.5 shrink-0 text-stone-500"
              />

              <p className="text-xs leading-relaxed text-stone-600">
                This request is{" "}
                {STATUS_LABELS[request.status]}.
                No further status changes are permitted.
              </p>
            </div>
          )}

          {removable && (
            <div className="border-t border-stone-200 pt-3">
              <button
                type="button"
                onClick={() => selectAction("REMOVE")}
                className="secondary-button w-full justify-start border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 size={16} />

                Remove request
              </button>
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleConfirm}
          noValidate
          className="space-y-4"
        >
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
            <h3 className="text-sm font-semibold text-stone-800">
              {action === "REMOVE"
                ? "Remove this request?"
                : ACTION_LABELS[action]}
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-stone-500">
              {action === "REMOVE"
                ? "This request will disappear from the desk, but its record and notes will remain securely stored in the database."
                : ACTION_DESCRIPTIONS[action]}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700"
            >
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
              />

              <div>
                <p>{error}</p>

                {fieldErrors._form?.map(
                  (message, index) => (
                    <p key={index} className="mt-1">
                      {message}
                    </p>
                  )
                )}
              </div>
            </div>
          )}

          {action === "APPROVED" && (
            <fieldset
              disabled={submitting}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label
                  htmlFor="resolution"
                  className="text-sm font-medium text-stone-700"
                >
                  Resolution
                  <span className="ml-1 text-red-500">
                    *
                  </span>
                </label>

                <select
                  id="resolution"
                  value={resolution}
                  aria-invalid={
                    Boolean(fieldErrors.resolution)
                  }
                  onChange={(event) => {
                    setResolution(
                      event.target.value as
                        | Resolution
                        | ""
                    );

                    setRefundAmount("");
                    setFieldErrors({});
                    setError(null);
                  }}
                  className="form-control"
                >
                  <option value="">
                    Select resolution
                  </option>

                  {RESOLUTIONS.map((value) => (
                    <option key={value} value={value}>
                      {RESOLUTION_LABELS[value]}
                    </option>
                  ))}
                </select>

                {fieldErrors.resolution?.map(
                  (message, index) => (
                    <p
                      key={index}
                      className="text-xs text-red-600"
                    >
                      {message}
                    </p>
                  )
                )}
              </div>

              {resolution === "REFUND" && (
                <div className="space-y-2">
                  <label
                    htmlFor="refundAmount"
                    className="text-sm font-medium text-stone-700"
                  >
                    Refund amount (INR)
                    <span className="ml-1 text-red-500">
                      *
                    </span>
                  </label>

                  <div className="relative">
                    <span className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-stone-500">
                      ₹
                    </span>

                    <input
                      id="refundAmount"
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={refundAmount}
                      aria-invalid={
                        Boolean(fieldErrors.refundAmount)
                      }
                      onChange={(event) => {
                        setRefundAmount(event.target.value);

                        setFieldErrors({});
                        setError(null);
                      }}
                      className="form-control pl-8"
                    />
                  </div>

                  {fieldErrors.refundAmount?.map(
                    (message, index) => (
                      <p
                        key={index}
                        className="text-xs text-red-600"
                      >
                        {message}
                      </p>
                    )
                  )}
                </div>
              )}
            </fieldset>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => selectAction(null)}
              className="secondary-button flex-1"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className={
                action === "REMOVE" ||
                action === "REJECTED"
                  ? "inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  : "primary-button flex-1"
              }
            >
              {submitting && (
                <Loader2
                  size={15}
                  className="animate-spin"
                />
              )}

              {submitting ? "Saving..." : "Confirm"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}