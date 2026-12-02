"use client";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type {
  Pagination as PaginationData,
} from "@/types";

interface PaginationProps {
  pagination: PaginationData;
  loading: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (limit: number) => void;
}

export default function Pagination({
  pagination,
  loading,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const {
    page,
    limit,
    total,
    totalPages,
  } = pagination;

  const start =
    total === 0
      ? 0
      : Math.min((page - 1) * limit + 1, total);

  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col gap-4 border-t border-stone-200 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
      <p
        aria-live="polite"
        className="text-sm text-stone-500"
      >
        Showing{" "}
        <span className="font-medium text-stone-800">
          {start}–{end}
        </span>{" "}
        of{" "}
        <span className="font-medium text-stone-800">
          {total}
        </span>{" "}
        requests
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <div className="flex items-center gap-2">
          <label
            htmlFor="page-size"
            className="text-xs text-stone-500"
          >
            Per page
          </label>

          <select
            id="page-size"
            value={limit}
            disabled={loading}
            onChange={(event) =>
              onPageSizeChange(
                Number(event.target.value)
              )
            }
            className="rounded-md border border-stone-200 bg-white px-2 py-2 text-xs text-stone-700 disabled:opacity-50"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        <nav
          aria-label="Request pagination"
          className="flex items-center gap-2"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={loading || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="secondary-button h-9 w-9 p-0"
          >
            <ChevronLeft size={16} />
          </button>

          <span className="min-w-12 text-center text-xs font-medium text-stone-600">
            {totalPages === 0 ? 0 : page} /{" "}
            {totalPages}
          </span>

          <button
            type="button"
            aria-label="Next page"
            disabled={
              loading ||
              totalPages === 0 ||
              page >= totalPages
            }
            onClick={() => onPageChange(page + 1)}
            className="secondary-button h-9 w-9 p-0"
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      </div>
    </div>
  );
}