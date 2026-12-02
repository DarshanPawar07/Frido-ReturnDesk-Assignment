"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Pencil,
  UserRound,
  Package,
  ClipboardList,
  CalendarDays,
  LockKeyhole,
  RefreshCw,
  Clock3,
} from "lucide-react";

import StatusBadge, {
  ReasonBadge,
} from "@/components/status-badge";

import RequestActions from "@/components/request-actions";
import NotesSection from "@/components/notes-section";

import { fetchRequest } from "@/lib/api-client";

import {
  canEdit,
  RESOLUTION_LABELS,
} from "@/lib/constants";

import type { RequestDetails } from "@/types";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function formatCurrency(amount: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount));
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-stone-500">
        {label}
      </dt>

      <dd className="mt-1.5 break-words text-sm font-medium text-stone-800">
        {children}
      </dd>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
        {icon}
      </div>

      <div>
        <h2 className="text-base font-semibold text-stone-900">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm leading-relaxed text-stone-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

export default function RequestDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const [request, setRequest] =
    useState<RequestDetails | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequest() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchRequest(
          id,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setRequest(data);
        }
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load the request."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRequest();

    return () => controller.abort();
  }, [id, refreshKey]);

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  return (
    <main className="mx-auto max-w-300 px-4 py-7 sm:px-6 sm:py-10 lg:px-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-accent"
      >
        <ArrowLeft size={16} />

        All return requests
      </Link>

      {loading ? (
        <div
          role="status"
          className="surface flex items-center justify-center gap-3 py-24 text-sm text-stone-500"
        >
          <Loader2
            size={20}
            className="animate-spin"
          />

          Loading request...
        </div>
      ) : error || !request ? (
        <div
          role="alert"
          className="surface flex flex-col items-center px-6 py-16 text-center"
        >
          <AlertCircle
            size={32}
            className="mb-4 text-red-500"
          />

          <h1 className="text-lg font-semibold">
            Unable to load request
          </h1>

          <p className="mt-2 max-w-md text-sm text-stone-500">
            {error ?? "Return request was not found."}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="secondary-button"
            >
              All requests
            </Link>

            <button
              type="button"
              onClick={refresh}
              className="secondary-button"
            >
              <RefreshCw size={15} />

              Try again
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Request heading */}
          <section className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="break-all text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
                  {request.reference}
                </h1>

                <StatusBadge status={request.status} />
              </div>

              <p className="mt-2 break-words text-sm text-stone-500">
                Return request for {request.itemName}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={refresh}
                aria-label="Refresh request"
                className="secondary-button h-10.5 w-10.5 p-0"
              >
                <RefreshCw size={16} />
              </button>

              {canEdit(request.status) && (
                <Link
                  href={`/requests/${id}/edit`}
                  className="secondary-button min-h-10.5 flex-1"
                >
                  <Pencil size={16} />

                  Edit details
                </Link>
              )}
            </div>
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Main details */}
            <div className="min-w-0 space-y-5">
              <section className="surface p-5 sm:p-7">
                <SectionHeading
                  icon={<UserRound size={19} />}
                  title="Customer information"
                  description="Contact details associated with this request."
                />

                <dl className="grid gap-5 sm:grid-cols-2">
                  <DetailField label="Full name">
                    {request.customerName}
                  </DetailField>

                  <DetailField label="Email address">
                    <a
                      href={`mailto:${request.customerEmail}`}
                      className="break-all text-accent hover:underline"
                    >
                      {request.customerEmail}
                    </a>
                  </DetailField>

                  <DetailField label="Phone number">
                    {request.customerPhone ||
                      "Not provided"}
                  </DetailField>
                </dl>
              </section>

              <section className="surface p-5 sm:p-7">
                <SectionHeading
                  icon={<Package size={19} />}
                  title="Order and item details"
                />

                <dl className="grid gap-5 sm:grid-cols-2">
                  <DetailField label="Order ID">
                    {request.orderId}
                  </DetailField>

                  <DetailField label="Item ID / SKU">
                    {request.itemId}
                  </DetailField>

                  <DetailField label="Item name">
                    {request.itemName}
                  </DetailField>

                  <DetailField label="Quantity">
                    {request.quantity}
                  </DetailField>

                  <DetailField label="Return reason">
                    <ReasonBadge
                      reason={request.reason}
                    />
                  </DetailField>
                </dl>
              </section>

              <NotesSection
                requestId={request.id}
                notes={request.notes}
                onNoteAdded={refresh}
              />
            </div>

            {/* Request sidebar */}
            <aside className="min-w-0 space-y-5">
              <RequestActions
                key={`${request.id}-${request.status}`}
                request={request}
                onUpdated={refresh}
              />

              <section className="surface p-5">
                <SectionHeading
                  icon={<ClipboardList size={19} />}
                  title="Request summary"
                />

                <dl className="space-y-5">
                  <DetailField label="Current status">
                    <StatusBadge
                      status={request.status}
                    />
                  </DetailField>

                  <DetailField label="Resolution">
                    {request.resolution
                      ? RESOLUTION_LABELS[
                          request.resolution
                        ]
                      : "Not decided"}
                  </DetailField>

                  {request.resolution === "REFUND" &&
                    request.refundAmount !== null && (
                      <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
                        <dt className="text-xs font-medium text-stone-500">
                          Refund amount
                        </dt>

                        <dd className="mt-2 break-all text-2xl font-semibold tracking-tight text-stone-900">
                          {formatCurrency(
                            request.refundAmount
                          )}
                        </dd>
                      </div>
                    )}

                  {!canEdit(request.status) && (
                    <div className="flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
                      <LockKeyhole
                        size={15}
                        className="mt-0.5 shrink-0 text-stone-500"
                      />

                      <p className="text-xs leading-relaxed text-stone-600">
                        This request has been decided.
                        Customer and item details are locked.
                        Notes can still be added.
                      </p>
                    </div>
                  )}
                </dl>
              </section>

              <section className="surface p-5">
                <SectionHeading
                  icon={<CalendarDays size={19} />}
                  title="Request history"
                />

                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    <Clock3
                      size={17}
                      className="mt-0.5 shrink-0 text-stone-400"
                    />

                    <div>
                      <p className="text-xs text-stone-500">
                        Created
                      </p>

                      <p className="mt-1 text-sm font-medium text-stone-700">
                        {formatDate(request.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <RefreshCw
                      size={17}
                      className="mt-0.5 shrink-0 text-stone-400"
                    />

                    <div>
                      <p className="text-xs text-stone-500">
                        Last updated
                      </p>

                      <p className="mt-1 text-sm font-medium text-stone-700">
                        {formatDate(request.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}