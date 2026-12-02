"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Info,
} from "lucide-react";

import RequestForm from "@/components/request-form";

import { createReturnRequest } from "@/lib/api-client";

import type {
  CreateRequestInput,
} from "@/lib/validation";

export default function NewRequestPage() {
  const router = useRouter();

  async function handleCreate(input: CreateRequestInput) {
    const request = await createReturnRequest(input);

    router.push(`/requests/${request.id}`);
  }

  return (
    <main className="mx-auto w-full min-w-0 max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-stone-500 hover:text-accent"
      >
        <ArrowLeft size={16} />
        Back to requests
      </Link>

      <div className="mb-7 min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          New return request
        </h1>

        <p className="mt-2 break-words text-sm leading-relaxed text-stone-500">
          Enter the customer and order details to raise a return request.
        </p>
      </div>

      <div className="mb-6 flex w-full min-w-0 items-start gap-3 rounded-lg border border-stone-200 bg-white p-4">
        <Info
          size={18}
          className="mt-0.5 shrink-0 text-stone-500"
        />

        <p className="min-w-0 flex-1 break-words text-sm leading-relaxed text-stone-600">
          A unique reference number will be generated automatically.
          Every new request starts with an Open status.
        </p>
      </div>

      <RequestForm
        onSubmit={handleCreate}
        submitLabel="Create request"
        cancelHref="/"
      />
    </main>
  );
}