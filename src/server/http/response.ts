/**
 * @file Shared HTTP JSON response, error envelope, and security header builders.
 * Usage: Import `okResponse`, `errorResponse`, `AppError`, and `getRequestId` in Next.js
 * route handlers to return `{ data | error, requestId }` with no-store/no-referrer headers.
 */
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

/**
 * Domain/HTTP error carrying an explicit status code and safe client error code.
 * Thrown by route helpers and services so errorResponse returns a structured
 * envelope without leaking stack traces or raw private inputs.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: { retryAfterSeconds?: number },
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.name = "AppError";
  }
}

/**
 * Extracts a validated caller request ID or generates a fresh server UUID.
 * Prevents log/header injection by accepting only 8-64 safe alphanumeric,
 * hyphen, or underscore characters.
 */
export function getRequestId(request?: Request): string {
  const incoming = request?.headers.get("x-request-id")?.trim();
  if (incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

/**
 * Builds standard JSON response headers disabling caching and referrer leakage.
 * Attaches Cache-Control: no-store, Referrer-Policy: no-referrer, and
 * X-Request-Id on every API and operator response.
 */
function buildResponseHeaders(requestId: string): HeadersInit {
  return {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Request-Id": requestId,
  };
}

/**
 * Serializes a raw JSON payload with standard no-store and referrer headers.
 * Retained for operator endpoints (/healthz, /readyz) and legacy routes until
 * all /api/v1 endpoints migrate to okResponse.
 */
export function jsonResponse<T>(
  data: T,
  status = 200,
  requestId: string = randomUUID(),
): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: buildResponseHeaders(requestId),
  });
}

/**
 * Wraps a successful API payload in the OpenAPI { data, requestId } envelope.
 * Attaches standard no-store, Referrer-Policy, and X-Request-Id headers on
 * every /api/v1 success response.
 */
export function okResponse<T>(
  data: T,
  status = 200,
  requestId: string = randomUUID(),
): NextResponse<{ data: T; requestId: string }> {
  return NextResponse.json(
    { data, requestId },
    {
      status,
      headers: buildResponseHeaders(requestId),
    },
  );
}

/**
 * Builds an empty HTTP 204 No Content response with standard no-store and referrer headers.
 * Used by leave, close, and session logout endpoints matching OpenAPI 3.1.
 */
export function noContentResponse(
  requestId: string = randomUUID(),
): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: buildResponseHeaders(requestId),
  });
}

/**
 * Converts known AppError instances or unexpected errors into safe JSON envelopes.
 * Emits { error: { code, message }, requestId } matching OpenAPI 3.1 while
 * hiding internal details on unexpected 500 failures.
 */
export function errorResponse(
  error: unknown,
  requestId: string = randomUUID(),
): NextResponse<{ error: { code: string; message: string }; requestId: string }> {
  if (error instanceof AppError) {
    const res = jsonResponse(
      {
        error: {
          code: error.code,
          message: error.message,
        },
        requestId,
      },
      error.status,
      requestId,
    );
    if (error.retryAfterSeconds !== undefined) {
      res.headers.set(
        "Retry-After",
        String(Math.max(1, Math.ceil(error.retryAfterSeconds))),
      );
    }
    return res;
  }

  // Keep client responses generic, but leave operators a request-correlated
  // diagnostic for unexpected failures without logging request bodies,
  // private inputs, provider payloads, or credentials.
  console.error("[allin] unexpected request failure", {
    requestId,
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorMessage: error instanceof Error ? error.message : String(error),
  });

  return jsonResponse(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
      },
      requestId,
    },
    500,
    requestId,
  );
}
