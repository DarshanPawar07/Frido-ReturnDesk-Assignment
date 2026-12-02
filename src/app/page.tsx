"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  Inbox,
} from "lucide-react";

import RequestFiltersBar from "@/components/request-filters";
import RequestTable from "@/components/request-table";
import Pagination from "@/components/pagination";

import { fetchRequests } from "@/lib/api-client";

import {
  DEFAULT_PAGE_SIZE,
  SEARCH_DEBOUNCE_MS,
} from "@/lib/constants";

import type {
  ListRequestsResponse,
  RequestFilters,
} from "@/types";

const INITIAL_FILTERS: RequestFilters = {
  search: "",
  status: "",
  reason: "",
  sort: "newest",
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
};

export default function HomePage() {
  const [filters, setFilters] =
    useState<RequestFilters>(INITIAL_FILTERS);

  const [searchValue, setSearchValue] =
    useState("");

  const [result, setResult] =
    useState<ListRequestsResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  // Debounce search instead of requesting on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const search = searchValue.trim();

      setFilters((previous) => {
        if (previous.search === search) {
          return previous;
        }

        return {
          ...previous,
          search,
          page: 1,
        };
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchValue]);

  // Fetch only the currently selected page from the server.
  useEffect(() => {
    const controller = new AbortController();

    async function loadRequests() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetchRequests(
          filters,
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        // Recover if the current page no longer exists.
        if (
          filters.page >
          Math.max(1, response.pagination.totalPages)
        ) {
          setFilters((previous) => ({
            ...previous,
            page: Math.max(
              1,
              response.pagination.totalPages
            ),
          }));

          return;
        }

        setResult(response);
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load return requests."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRequests();

    return () => controller.abort();
  }, [filters, refreshKey]);

  function updateFilters(
    changes: Partial<RequestFilters>
  ) {
    setFilters((previous) => ({
      ...previous,
      ...changes,
      page: 1,
    }));
  }

  function resetFilters() {
    setSearchValue("");

    setFilters({
      ...INITIAL_FILTERS,
    });
  }

  function refresh() {
    setRefreshKey((previous) => previous + 1);
  }

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.reason);

  return (
    <main className="mx-auto max-w-350 px-4 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-2 text-xs text-stone-500"
      >
        <Inbox size={14} />

        <span>Workspace</span>

        <ChevronRight size={13} />

        <span className="font-medium text-stone-700">
          Returns
        </span>
      </nav>

      {/* Page heading */}
      <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-[34px]">
              Return requests
            </h1>

            {result && !error && (
              <span
                aria-label={`${result.pagination.total} matching requests`}
                className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600"
              >
                {result.pagination.total}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm leading-relaxed text-stone-500">
            Manage, review and resolve customer return
            requests from one workspace.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Refresh return requests"
            title="Refresh requests"
            onClick={refresh}
            disabled={loading}
            className="secondary-button h-10.5 w-10.5 p-0"
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin" : ""
              }
            />
          </button>

          <Link
            href="/requests/new"
            className="primary-button min-h-10.5 flex-1 sm:flex-none"
          >
            <Plus size={17} strokeWidth={2} />

            New request
          </Link>
        </div>
      </section>

      {/* Request workspace */}
      <section
        aria-label="Return request list"
        className="surface overflow-hidden"
      >
        <RequestFiltersBar
          filters={filters}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          onFilterChange={updateFilters}
          onReset={resetFilters}
        />

        {/* Server error */}
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center px-5 py-16 text-center"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-600">
              <AlertCircle size={24} />
            </div>

            <h2 className="text-base font-semibold text-stone-900">
              Unable to load requests
            </h2>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-500">
              {error}
            </p>

            <button
              type="button"
              onClick={refresh}
              className="secondary-button mt-5"
            >
              <RefreshCw size={15} />

              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Loading indicator */}
            <div className="h-0.5 overflow-hidden">
              {loading && (
                <div className="h-full w-full animate-pulse bg-indigo-200" />
              )}
            </div>

            <RequestTable
              requests={result?.data ?? []}
              loading={loading}
              hasFilters={hasFilters}
              onReset={resetFilters}
            />

            {result && (
              <Pagination
                pagination={result.pagination}
                loading={loading}
                onPageChange={(page) =>
                  setFilters((previous) => ({
                    ...previous,
                    page,
                  }))
                }
                onPageSizeChange={(limit) =>
                  updateFilters({ limit })
                }
              />
            )}
          </>
        )}
      </section>

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
        <span>ReturnDesk · Returns management</span>

        <span>Customer support workspace</span>
      </footer>
    </main>
  );
}