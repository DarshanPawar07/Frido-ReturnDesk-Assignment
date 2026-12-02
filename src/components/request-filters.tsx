"use client";

import {
  Search,
  ChevronDown,
  X,
  ArrowDownUp,
} from "lucide-react";

import {
  STATUSES,
  REASONS,
  STATUS_LABELS,
  REASON_LABELS,
  type RequestStatus,
  type ReturnReason,
  type SortOption,
} from "@/lib/constants";

import type { RequestFilters } from "@/types";

interface RequestFiltersProps {
  filters: RequestFilters;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onFilterChange: (
    filters: Partial<RequestFilters>
  ) => void;
  onReset: () => void;
}

const sortOptions: {
  value: SortOption;
  label: string;
}[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "customer_asc", label: "Customer A–Z" },
  { value: "customer_desc", label: "Customer Z–A" },
];

export default function RequestFiltersBar({
  filters,
  searchValue,
  onSearchChange,
  onFilterChange,
  onReset,
}: RequestFiltersProps) {
  const hasFilters =
    searchValue !== "" ||
    filters.status !== "" ||
    filters.reason !== "" ||
    filters.sort !== "newest";

  return (
    <div className="flex flex-col gap-3 border-b border-stone-200 p-4 sm:p-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
          />

          <input
            type="search"
            aria-label="Search return requests"
            placeholder="Search customer, order or reference..."
            value={searchValue}
            maxLength={200}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            className="form-control min-h-10.5 pr-10 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
          />

          {searchValue && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:text-stone-700"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="relative">
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(event) =>
                onFilterChange({
                  status: event.target.value as
                    | RequestStatus
                    | "",
                })
              }
              className="form-control min-h-10.5 appearance-none pr-8 sm:w-36"
            >
              <option value="">All statuses</option>

              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-stone-400"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by reason"
              value={filters.reason}
              onChange={(event) =>
                onFilterChange({
                  reason: event.target.value as
                    | ReturnReason
                    | "",
                })
              }
              className="form-control min-h-10.5 appearance-none pr-8 sm:w-44"
            >
              <option value="">All reasons</option>

              {REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REASON_LABELS[reason]}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-stone-400"
            />
          </div>

          <div className="relative col-span-2 sm:col-span-1">
            <ArrowDownUp
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-500"
            />

            <select
              aria-label="Sort requests"
              value={filters.sort}
              onChange={(event) =>
                onFilterChange({
                  sort: event.target.value as SortOption,
                })
              }
              className="form-control min-h-10.5 appearance-none pr-8 pl-9 sm:w-43"
            >
              {sortOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-stone-400"
            />
          </div>
        </div>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            <X size={13} />
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}