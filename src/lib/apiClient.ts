/**
 * @file CSRF-aware fetch wrapper and 3-second polling helper for AllIn API v1 endpoints.
 * Usage: Import `apiRequest` and `pollOccasionState` in client components to unwrap
 * `{ data, requestId }` envelopes, enforce `no-store`, and attach `X-CSRF-Token` on writes.
 */

export const DEFAULT_POLL_INTERVAL_MS = 3_000;

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface ApiEnvelope<T> {
  data: T;
  requestId: string;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  csrfToken?: string | null;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

/**
 * Executes a `no-store` JSON request against `/api/v1/*`, attaching `X-CSRF-Token`
 * only on mutating methods and throwing `ApiClientError` for non-2xx responses.
 */
export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const method = options.method ?? "GET";
  const headers = new Headers(options.headers);

  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (MUTATING_METHODS.has(method) && options.csrfToken) {
    headers.set("X-CSRF-Token", options.csrfToken);
  }

  const response = await fetch(url, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
    signal: options.signal,
  });

  if (response.status === 204) {
    return {
      data: undefined as T,
      requestId: response.headers.get("x-request-id") ?? "",
    };
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const errorObj = (payload.error ?? {}) as { code?: string; message?: string };
    throw new ApiClientError(
      errorObj.message ?? `Request failed with HTTP ${response.status}.`,
      response.status,
      errorObj.code ?? "HTTP_ERROR",
      typeof payload.requestId === "string" ? payload.requestId : undefined,
    );
  }

  return {
    data: ("data" in payload ? payload.data : payload) as T,
    requestId:
      typeof payload.requestId === "string"
        ? payload.requestId
        : (response.headers.get("x-request-id") ?? ""),
  };
}

export interface PollOptions {
  intervalMs?: number;
  signal?: AbortSignal;
}

/**
 * Schedules a recurring state refresh callback (default every 3s) that stops cleanly
 * on abort or when the returned cleanup function is invoked.
 */
export function pollOccasionState(
  onTick: () => Promise<void> | void,
  options: PollOptions = {},
): () => void {
  const intervalMs = options.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  let stopped = options.signal?.aborted ?? false;
  let inFlight = false;

  const stop = () => {
    stopped = true;
    clearInterval(timer);
    options.signal?.removeEventListener("abort", stop);
  };

  const timer = setInterval(() => {
    if (stopped || inFlight) return;
    inFlight = true;
    Promise.resolve(onTick()).finally(() => {
      inFlight = false;
    });
  }, intervalMs);

  options.signal?.addEventListener("abort", stop, { once: true });
  return stop;
}
