import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import type {
  ReturnRequest,
  RequestDetails,
  ListRequestsResponse,
  DataResponse,
  ApiErrorResponse,
} from "../src/types";

const BASE_URL = (
  process.env.TEST_BASE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

async function api<T = unknown>(
  method: string,
  path: string,
  expectedStatus: number,
  body?: unknown
): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body:
      body !== undefined
        ? JSON.stringify(body)
        : undefined,
  });

  const text = await response.text();

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path}: ${text}`
  );

  if (expectedStatus === 204) {
    assert.equal(text, "");
    return undefined as T;
  }

  assert.match(
    response.headers.get("content-type") ?? "",
    /application\/json/
  );

  const payload = JSON.parse(text);

  if (expectedStatus >= 400) {
    const failure = payload as ApiErrorResponse;

    assert.ok(failure.error);
    assert.equal(typeof failure.error.code, "string");
    assert.equal(typeof failure.error.message, "string");
    assert.ok("details" in failure.error);
  }

  return payload as T;
}

test(
  "ReturnDesk API integration and business rules",
  { timeout: 180000 },
  async (t) => {
    const orderId =
      `TEST-${randomUUID()}`.toUpperCase();

    const input = {
      customerName: "Integration Test Customer",
      customerEmail: "integration@example.com",
      customerPhone: null,
      orderId,
      itemId: "TEST-SKU-001",
      itemName: "Test Product",
      quantity: 1,
      reason: "DAMAGED",
    };

    let requestId = "";
    let secondRequestId = "";
    let rejectedRequestId = "";

    await t.test("Create request and generate reference", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "POST",
        "/api/requests",
        201,
        input
      );

      requestId = result.data.id;

      assert.equal(result.data.status, "OPEN");

      assert.match(
        result.data.reference,
        /^RD-\d{4}-\d{5,}$/
      );

      assert.equal(result.data.resolution, null);
      assert.equal(result.data.refundAmount, null);
    });

    await t.test("Reject duplicate live request", async () => {
      const result = await api<ApiErrorResponse>(
        "POST",
        "/api/requests",
        409,
        {
          ...input,
          orderId: input.orderId.toLowerCase(),
        }
      );

      assert.equal(
        result.error.code,
        "DUPLICATE_REQUEST"
      );
    });

    await t.test("Reject invalid create input", async () => {
      await api(
        "POST",
        "/api/requests",
        422,
        {
          ...input,
          quantity: 0,
        }
      );
    });

    await t.test("Reject client-supplied reference", async () => {
      await api(
        "POST",
        "/api/requests",
        422,
        {
          ...input,
          reference: "CLIENT-REFERENCE",
        }
      );
    });

    await t.test("Search, filter, sort and paginate together", async () => {
      const query = new URLSearchParams({
        search: orderId,
        status: "OPEN",
        reason: "DAMAGED",
        sort: "newest",
        page: "1",
        limit: "1",
      });

      const result = await api<ListRequestsResponse>(
        "GET",
        `/api/requests?${query}`,
        200
      );

      assert.equal(result.pagination.total, 1);
      assert.equal(result.data.length, 1);
      assert.equal(result.data[0].id, requestId);
    });

    await t.test("Reject invalid pagination", async () => {
      await api(
        "GET",
        "/api/requests?page=0",
        400
      );
    });

    await t.test("Reject invalid UUID", async () => {
      await api(
        "GET",
        "/api/requests/invalid-id",
        400
      );
    });

    await t.test("Allow editing an Open request", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "PATCH",
        `/api/requests/${requestId}`,
        200,
        { quantity: 2 }
      );

      assert.equal(result.data.quantity, 2);
    });

    await t.test("Reject illegal Open to Completed transition", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        409,
        { status: "COMPLETED" }
      );
    });

    await t.test("Allow Open to In Review", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        200,
        { status: "IN_REVIEW" }
      );
    });

    await t.test("Reject removal while In Review", async () => {
      await api(
        "DELETE",
        `/api/requests/${requestId}`,
        409
      );
    });

    await t.test("Reject approval without resolution", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        422,
        { status: "APPROVED" }
      );
    });

    await t.test("Reject refund without amount", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        422,
        {
          status: "APPROVED",
          resolution: "REFUND",
        }
      );
    });

    await t.test("Reject zero refund", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        422,
        {
          status: "APPROVED",
          resolution: "REFUND",
          refundAmount: "0.00",
        }
      );
    });

    await t.test("Reject refund amount for Replacement", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        422,
        {
          status: "APPROVED",
          resolution: "REPLACEMENT",
          refundAmount: "500.00",
        }
      );
    });

    await t.test("Approve with valid refund", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "PATCH",
        `/api/requests/${requestId}/status`,
        200,
        {
          status: "APPROVED",
          resolution: "REFUND",
          refundAmount: "499.99",
        }
      );

      assert.equal(result.data.status, "APPROVED");
      assert.equal(result.data.resolution, "REFUND");
      assert.equal(result.data.refundAmount, "499.99");
    });

    await t.test("Reject editing an Approved request", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}`,
        409,
        { customerName: "Changed Customer" }
      );
    });

    await t.test("Reject removal of an Approved request", async () => {
      await api(
        "DELETE",
        `/api/requests/${requestId}`,
        409
      );
    });

    await t.test("Approved request still blocks duplicates", async () => {
      await api(
        "POST",
        "/api/requests",
        409,
        input
      );
    });

    await t.test("Allow Approved to Completed", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "PATCH",
        `/api/requests/${requestId}/status`,
        200,
        { status: "COMPLETED" }
      );

      assert.equal(result.data.status, "COMPLETED");
      assert.equal(result.data.refundAmount, "499.99");
    });

    await t.test("Completed status is final", async () => {
      await api(
        "PATCH",
        `/api/requests/${requestId}/status`,
        409,
        { status: "OPEN" }
      );
    });

    await t.test("Allow permanent notes after completion", async () => {
      await api(
        "POST",
        `/api/requests/${requestId}/notes`,
        201,
        { content: "First integration test note." }
      );

      await api(
        "POST",
        `/api/requests/${requestId}/notes`,
        201,
        { content: "Second integration test note." }
      );

      const result = await api<DataResponse<RequestDetails>>(
        "GET",
        `/api/requests/${requestId}`,
        200
      );

      assert.equal(result.data.notes.length, 2);

      assert.deepEqual(
        result.data.notes.map((note) => note.content),
        [
          "First integration test note.",
          "Second integration test note.",
        ]
      );
    });

    await t.test("Reject empty notes", async () => {
      await api(
        "POST",
        `/api/requests/${requestId}/notes`,
        422,
        { content: "   " }
      );
    });

    await t.test("Reject unsupported note deletion", async () => {
      await api(
        "DELETE",
        `/api/requests/${requestId}/notes`,
        405
      );
    });

    await t.test("Allow a new request after completion", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "POST",
        "/api/requests",
        201,
        input
      );

      secondRequestId = result.data.id;

      assert.notEqual(secondRequestId, requestId);
    });

    await t.test("Allow soft deletion of Open request", async () => {
      await api(
        "DELETE",
        `/api/requests/${secondRequestId}`,
        204
      );

      await api(
        "GET",
        `/api/requests/${secondRequestId}`,
        404
      );
    });

    await t.test("Allow another request after removal", async () => {
      const result = await api<DataResponse<ReturnRequest>>(
        "POST",
        "/api/requests",
        201,
        input
      );

      rejectedRequestId = result.data.id;
    });

    await t.test("Allow rejection from In Review", async () => {
      await api(
        "PATCH",
        `/api/requests/${rejectedRequestId}/status`,
        200,
        { status: "IN_REVIEW" }
      );

      await api(
        "PATCH",
        `/api/requests/${rejectedRequestId}/status`,
        200,
        { status: "REJECTED" }
      );
    });

    await t.test("Reject changes to Rejected status", async () => {
      await api(
        "PATCH",
        `/api/requests/${rejectedRequestId}/status`,
        409,
        { status: "OPEN" }
      );
    });

    await t.test("Allow removal of Rejected request", async () => {
      await api(
        "DELETE",
        `/api/requests/${rejectedRequestId}`,
        204
      );

      await api(
        "GET",
        `/api/requests/${rejectedRequestId}`,
        404
      );
    });

    await t.test("Exclude removed records from list", async () => {
      const query = new URLSearchParams({
        search: orderId,
      });

      const result = await api<ListRequestsResponse>(
        "GET",
        `/api/requests?${query}`,
        200
      );

      assert.equal(result.pagination.total, 1);
      assert.equal(result.data[0].id, requestId);
    });

    await t.test("Unknown API endpoint returns JSON 404", async () => {
      await api(
        "GET",
        "/api/unknown-endpoint",
        404
      );
    });

    await t.test("Malformed JSON returns HTTP 400", async () => {
      const response = await fetch(
        `${BASE_URL}/api/requests`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: "{invalid json",
        }
      );

      assert.equal(response.status, 400);

      const result =
        await response.json() as ApiErrorResponse;

      assert.equal(result.error.code, "INVALID_JSON");
    });
  }
);