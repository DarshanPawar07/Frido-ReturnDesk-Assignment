import type {
  ApiErrorResponse,
  DataResponse,
  ListRequestsResponse,
  RequestDetails,
  RequestFilters,
  RequestNote,
  ReturnRequest,
} from "../types";

import type {
  CreateRequestInput,
  UpdateRequestInput,
  TransitionStatusInput,
  CreateNoteInput,
} from "./validation";

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: Record<string, string[]> | null = null
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let payload: ApiErrorResponse | null = null;

    try {
      payload = await response.json();
    } catch {
      // Handle unexpected non-JSON responses safely.
    }

    throw new ApiClientError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ??
        `Request failed with status ${response.status}.`,
      payload?.error?.details ?? null
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function fetchRequests(
  filters: RequestFilters,
  signal?: AbortSignal
): Promise<ListRequestsResponse> {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.reason) {
    params.set("reason", filters.reason);
  }

  params.set("sort", filters.sort);
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));

  return apiFetch<ListRequestsResponse>(
    `/api/requests?${params.toString()}`,
    { signal }
  );
}

export async function fetchRequest(
  id: string,
  signal?: AbortSignal
): Promise<RequestDetails> {
  const response = await apiFetch<
    DataResponse<RequestDetails>
  >(`/api/requests/${encodeURIComponent(id)}`, {
    signal,
  });

  return response.data;
}

export async function createReturnRequest(
  input: CreateRequestInput
): Promise<ReturnRequest> {
  const response = await apiFetch<
    DataResponse<ReturnRequest>
  >("/api/requests", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function updateReturnRequest(
  id: string,
  input: UpdateRequestInput
): Promise<ReturnRequest> {
  const response = await apiFetch<
    DataResponse<ReturnRequest>
  >(`/api/requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function changeRequestStatus(
  id: string,
  input: TransitionStatusInput
): Promise<ReturnRequest> {
  const response = await apiFetch<
    DataResponse<ReturnRequest>
  >(`/api/requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function createRequestNote(
  id: string,
  input: CreateNoteInput
): Promise<RequestNote> {
  const response = await apiFetch<
    DataResponse<RequestNote>
  >(`/api/requests/${encodeURIComponent(id)}/notes`, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function deleteReturnRequest(
  id: string
): Promise<void> {
  await apiFetch<void>(
    `/api/requests/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}