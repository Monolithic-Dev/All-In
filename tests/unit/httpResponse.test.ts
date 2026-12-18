import { describe, it, expect } from "vitest";
import {
  AppError,
  errorResponse,
  jsonResponse,
  okResponse,
} from "@/server/http/response";

describe("HTTP Envelope & Security Headers (Slice 00.3)", () => {
  it("okResponse wraps payload in { data, requestId } with security headers", async () => {
    const res = okResponse({ occasionId: "occ-1" }, 201, "req-12345678");

    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("x-request-id")).toBe("req-12345678");

    const body = await res.json();
    expect(body).toEqual({
      data: { occasionId: "occ-1" },
      requestId: "req-12345678",
    });
  });

  it("errorResponse returns { error: { code, message }, requestId } with security headers", async () => {
    const res = errorResponse(
      new AppError(409, "CONFLICT", "Stale revision."),
      "req-abcdef12",
    );

    expect(res.status).toBe(409);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("x-request-id")).toBe("req-abcdef12");

    const body = await res.json();
    expect(body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Stale revision.",
      },
      requestId: "req-abcdef12",
    });
  });

  it("jsonResponse includes Referrer-Policy: no-referrer", () => {
    const res = jsonResponse({ status: "ok" }, 200, "req-99999999");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  });
});
