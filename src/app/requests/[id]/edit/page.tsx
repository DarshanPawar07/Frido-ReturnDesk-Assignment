"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  LockKeyhole,
} from "lucide-react";

import RequestForm from "@/components/request-form";

import {
  fetchRequest,
  updateReturnRequest,
} from "@/lib/api-client";

import {
  canEdit,
  STATUS_LABELS,
} from "@/lib/constants";

import type {
  CreateRequestInput,
} from "@/lib/validation";

import type { RequestDetails } from "@/types";

export default function EditRequestPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [request, setRequest] =
    useState<RequestDetails | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequest() {
      setLoading(true);
      setError(null);
      setRequest(null);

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
  }, [id, retry]);

  async function handleUpdate(input: CreateRequestInput) {
    await updateReturnRequest(id, input);

    router.push(`/requests/${id}`);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      <Link
        href={`/requests/${id}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-accent"
      >
        <ArrowLeft size={16} />

        Back to request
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

          <p className="mt-2 text-sm text-stone-500">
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
              onClick={() => setRetry((value) => value + 1)}
              className="primary-button"
            >
              Try again
            </button>
          </div>
        </div>
      ) : !canEdit(request.status) ? (
        <div className="surface flex flex-col items-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-stone-200 bg-stone-50">
            <LockKeyhole
              size={24}
              className="text-stone-500"
            />
          </div>

          <h1 className="text-lg font-semibold">
            This request is locked
          </h1>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-500">
            Request {request.reference} is currently{" "}
            {STATUS_LABELS[request.status]}.
            Customer and item details can only be edited while
            a request is Open or In Review.
          </p>

          <Link
            href={`/requests/${id}`}
            className="secondary-button mt-5"
          >
            View request
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-7">
            <p className="mb-2 text-sm font-medium text-accent">
              {request.reference}
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
              Edit request
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-stone-500">
              Update the customer, order or item information
              before a decision is made.
            </p>
          </div>

          <RequestForm
            key={request.id}
            initialData={request}
            onSubmit={handleUpdate}
            submitLabel="Save changes"
            cancelHref={`/requests/${id}`}
          />
        </>
      )}
    </main>
  );
}