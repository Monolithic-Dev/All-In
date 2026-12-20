import { describe, it, expect, vi, afterEach } from "vitest";
import {
  ApiClientError,
  DEFAULT_POLL_INTERVAL_MS,
  apiRequest,
  pollOccasionState,
} from "@/lib/apiClient";
import { ModeBanner } from "@/components/ModeBanner";
import { EvidenceBadge } from "@/components/EvidenceBadge";

describe("CSRF API client, 3s polling helper, and persistent badges", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("exports 3000ms default poll interval and persistent badge components", () => {
    expect(DEFAULT_POLL_INTERVAL_MS).toBe(3_000);
    expect(typeof ModeBanner).toBe("function");
    expect(typeof EvidenceBadge).toBe("function");
  });

  it("attaches X-CSRF-Token on mutating requests and unwraps { data, requestId } envelopes", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { rev: 2 }, requestId: "req_1" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const res = await apiRequest<{ rev: number }>("/api/v1/occasions/123/repair", {
      method: "POST",
      csrfToken: "csrf_abc",
      body: { expectedRev: 1 },
    });

    expect(res).toEqual({ data: { rev: 2 }, requestId: "req_1" });
    const [, init] = fetchSpy.mock.calls[0]!;
    const headers = new Headers(init?.headers);
    expect(headers.get("x-csrf-token")).toBe("csrf_abc");
    expect(headers.get("content-type")).toBe("application/json");
    expect(init?.cache).toBe("no-store");
  });

  it("throws ApiClientError with status, code, and requestId on non-2xx responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { code: "CONFLICT", message: "Revision mismatch." },
          requestId: "req_err",
        }),
        { status: 409, headers: { "content-type": "application/json" } },
      ),
    );

    await expect(
      apiRequest("/api/v1/occasions/123/repair", {
        method: "POST",
        csrfToken: "csrf_abc",
        body: { expectedRev: 1 },
      }),
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 409,
      code: "CONFLICT",
      requestId: "req_err",
    } satisfies Partial<ApiClientError>);
  });

  it("omits X-CSRF-Token on GET requests", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { ok: true }, requestId: "req_get" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await apiRequest("/api/v1/occasions/123/shared", { method: "GET", csrfToken: "csrf_abc" });
    const [, init] = fetchSpy.mock.calls[0]!;
    const headers = new Headers(init?.headers);
    expect(headers.get("x-csrf-token")).toBeNull();
  });

  it("polls every 3000ms and stops cleanly when aborted", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const tick = vi.fn().mockResolvedValue(undefined);

    const stop = pollOccasionState(tick, {
      intervalMs: DEFAULT_POLL_INTERVAL_MS,
      signal: controller.signal,
    });

    await vi.advanceTimersByTimeAsync(9_000);
    expect(tick).toHaveBeenCalledTimes(3);

    controller.abort();
    await vi.advanceTimersByTimeAsync(6_000);
    expect(tick).toHaveBeenCalledTimes(3);
    stop();
  });
});
