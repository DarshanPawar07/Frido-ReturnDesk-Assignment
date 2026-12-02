import Link from "next/link";

import {
  ArrowUpRight,
  PackageSearch,
} from "lucide-react";

import type { ReturnRequest } from "@/types";

import StatusBadge, {
  ReasonBadge,
} from "./status-badge";

interface RequestTableProps {
  requests: ReturnRequest[];
  loading: boolean;
  hasFilters: boolean;
  onReset: () => void;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function TableSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading return requests"
      className="divide-y divide-stone-100"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          className="grid animate-pulse grid-cols-2 gap-4 p-5 md:grid-cols-5"
        >
          {Array.from(
            { length: 5 },
            (_, column) => (
              <div
                key={column}
                className={`h-4 rounded bg-stone-100 ${
                  column > 1 ? "hidden md:block" : ""
                }`}
              />
            )
          )}
        </div>
      ))}
    </div>
  );
}

export default function RequestTable({
  requests,
  loading,
  hasFilters,
  onReset,
}: RequestTableProps) {
  if (loading && requests.length === 0) {
    return <TableSkeleton />;
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-20 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-stone-200 bg-stone-50 text-stone-400">
          <PackageSearch size={27} strokeWidth={1.5} />
        </div>

        <h2 className="text-base font-semibold text-stone-900">
          No requests found
        </h2>

        <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-500">
          {hasFilters
            ? "No return requests match your current search or filters. Try adjusting them."
            : "There are no return requests yet. Create your first request to get started."}
        </p>

        {hasFilters ? (
          <button
            type="button"
            onClick={onReset}
            className="secondary-button mt-5"
          >
            Clear filters
          </button>
        ) : (
          <Link
            href="/requests/new"
            className="primary-button mt-5"
          >
            Create request
          </Link>
        )}
      </div>
    );
  }

  return (
    <div
      aria-busy={loading}
      className={loading ? "opacity-60" : ""}
    >
      {/* Desktop table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50/70">
            <tr>
              <th className="px-5 py-3 text-xs font-medium text-stone-500">
                Reference
              </th>

              <th className="px-4 py-3 text-xs font-medium text-stone-500">
                Customer
              </th>

              <th className="px-4 py-3 text-xs font-medium text-stone-500">
                Item / Order
              </th>

              <th className="px-4 py-3 text-xs font-medium text-stone-500">
                Reason
              </th>

              <th className="px-4 py-3 text-xs font-medium text-stone-500">
                Status
              </th>

              <th className="px-4 py-3 text-xs font-medium text-stone-500">
                Created
              </th>

              <th className="px-5 py-3">
                <span className="sr-only">
                  View request
                </span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-stone-100">
            {requests.map((request) => (
              <tr
                key={request.id}
                className="group hover:bg-stone-50/70"
              >
                <td className="px-5 py-4">
                  <Link
                    href={`/requests/${request.id}`}
                    className="whitespace-nowrap text-sm font-medium text-accent hover:underline"
                  >
                    {request.reference}
                  </Link>
                </td>

                <td className="px-4 py-4">
                  <p className="max-w-45 truncate font-medium text-stone-800">
                    {request.customerName}
                  </p>

                  <p className="mt-1 max-w-45 truncate text-xs text-stone-500">
                    {request.customerEmail}
                  </p>
                </td>

                <td className="px-4 py-4">
                  <p className="max-w-45 truncate font-medium text-stone-700">
                    {request.itemName}
                  </p>

                  <p className="mt-1 text-xs text-stone-500">
                    {request.orderId} · Qty {request.quantity}
                  </p>
                </td>

                <td className="px-4 py-4">
                  <ReasonBadge reason={request.reason} />
                </td>

                <td className="px-4 py-4">
                  <StatusBadge status={request.status} />
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-xs text-stone-500">
                  {formatDate(request.createdAt)}
                </td>

                <td className="px-5 py-4">
                  <Link
                    href={`/requests/${request.id}`}
                    aria-label={`View ${request.reference}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-accent"
                  >
                    <ArrowUpRight size={16} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile and tablet cards */}
      <div className="divide-y divide-stone-100 lg:hidden">
        {requests.map((request) => (
          <Link
            key={request.id}
            href={`/requests/${request.id}`}
            className="block p-4 hover:bg-stone-50 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-accent">
                {request.reference}
              </span>

              <StatusBadge status={request.status} />
            </div>

            <div className="mt-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-stone-800">
                  {request.customerName}
                </p>

                <p className="mt-1 break-all text-xs text-stone-500">
                  {request.customerEmail}
                </p>
              </div>

              <ArrowUpRight
                size={17}
                className="mt-1 shrink-0 text-stone-400"
              />
            </div>

            <div className="mt-4">
              <p className="break-words text-sm text-stone-700">
                {request.itemName}
              </p>

              <p className="mt-1 break-all text-xs text-stone-500">
                {request.orderId} · Qty {request.quantity}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <ReasonBadge reason={request.reason} />

              <span className="text-xs text-stone-500">
                {formatDate(request.createdAt)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}