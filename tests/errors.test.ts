import { test } from "node:test";
import assert from "node:assert/strict";

import {
  AppError,
  handleApiError,
} from "../src/lib/errors";

const networkCodes = [
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ECONNRESET",
  "ECONNABORTED",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
];

for (const code of networkCodes) {
  test(`${code} returns HTTP 503`, async () => {
    const error = Object.assign(
      new Error("Simulated network failure"),
      { code }
    );

    const response = handleApiError(error);
    const body = await response.json();

    assert.equal(response.status, 503);

    assert.equal(
      body.error.code,
      "DATABASE_UNAVAILABLE"
    );

    assert.equal(body.error.details, null);
  });
}

test("Handles wrapped Drizzle connectivity errors", async () => {
  const networkError = Object.assign(
    new Error("DNS lookup failed"),
    { code: "ENOTFOUND" }
  );

  const wrappedError = Object.assign(
    new Error("Database query failed"),
    { cause: networkError }
  );

  const response = handleApiError(wrappedError);
  const body = await response.json();

  assert.equal(response.status, 503);

  assert.equal(
    body.error.code,
    "DATABASE_UNAVAILABLE"
  );
});

test("Handles aggregate connection errors", async () => {
  const error = new AggregateError([
    Object.assign(
      new Error("Connection refused"),
      { code: "ECONNREFUSED" }
    ),
    Object.assign(
      new Error("Network unreachable"),
      { code: "ENETUNREACH" }
    ),
  ]);

  const response = handleApiError(error);

  assert.equal(response.status, 503);
});

test("PostgreSQL shutdown returns HTTP 503", async () => {
  const error = Object.assign(
    new Error("Database unavailable"),
    { code: "57P01" }
  );

  const response = handleApiError(error);

  assert.equal(response.status, 503);
});

test("Duplicate request still returns HTTP 409", async () => {
  const error = Object.assign(
    new Error("Unique constraint violation"),
    {
      code: "23505",
      constraint: "unique_live_request",
    }
  );

  const response = handleApiError(error);
  const body = await response.json();

  assert.equal(response.status, 409);

  assert.equal(
    body.error.code,
    "DUPLICATE_REQUEST"
  );
});

test("Application errors retain their original status", async () => {
  const error = new AppError(
    404,
    "REQUEST_NOT_FOUND",
    "Return request was not found."
  );

  const response = handleApiError(error);

  assert.equal(response.status, 404);
});

test("Unexpected errors still return HTTP 500", async () => {
  const response = handleApiError(
    new Error("Unexpected failure")
  );

  const body = await response.json();

  assert.equal(response.status, 500);

  assert.equal(
    body.error.code,
    "INTERNAL_ERROR"
  );
});

test("Database errors do not expose sensitive information", async () => {
  const error = Object.assign(
    new Error("Sensitive internal connection information"),
    { code: "ENOTFOUND" }
  );

  const response = handleApiError(error);
  const body = await response.text();

  assert.equal(response.status, 503);

  assert.ok(
    !body.includes("Sensitive internal connection information")
  );
});