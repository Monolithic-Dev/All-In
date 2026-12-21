import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { assertSameOrigin, assertCsrf } from "@/server/http/auth";
import { AppError, errorResponse } from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { enforceRateLimit } from "@/server/security/rateLimit";
import { POST as postOccasions } from "@/app/api/v1/occasions/route";
import { POST as postRedeem } from "@/app/api/v1/invites/redeem/route";
import * as authModule from "@/server/http/auth";
import * as occasionsService from "@/domains/occasions/service";
import { resetEnvCache } from "@/server/env";
import { z } from "zod";

describe("HTTP Origin, CSRF, body caps, 429 Retry-After, and active-session bootstrap guard", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    resetEnvCache();
    process.env = {
      ...originalEnv,
      DATABASE_URL: "postgresql://localhost:5432/test",
      APP_ENCRYPTION_KEY: "a".repeat(64),
      APP_HMAC_KEY: "b".repeat(64),
      ALLIN_CSRF_KEY: "c".repeat(64),
      APP_ORIGIN: "http://localhost:3000",
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = originalEnv;
    resetEnvCache();
  });

  it("denies missing or foreign Origin on state-changing requests with 403", () => {
    const missingOriginReq = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: { host: "localhost:3000" },
    });
    expect(() => assertSameOrigin(missingOriginReq)).toThrow(AppError);
    try {
      assertSameOrigin(missingOriginReq);
    } catch (err) {
      expect((err as AppError).status).toBe(403);
    }

    const foreignOriginReq = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    try {
      assertSameOrigin(foreignOriginReq);
      expect.unreachable("expected 403");
    } catch (err) {
      expect((err as AppError).status).toBe(403);
    }

    const validReq = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    expect(() => assertSameOrigin(validReq)).not.toThrow();

    const proxiedHostReq = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
    });
    expect(() => assertSameOrigin(proxiedHostReq)).not.toThrow();
  });

  it("rejects missing or invalid X-CSRF-Token with 403", () => {
    const missingReq = new Request("http://localhost:3000/api/v1/occasions/1/freeze", {
      method: "POST",
    });
    expect(() => assertCsrf(missingReq, "expected-csrf")).toThrow(AppError);

    const wrongReq = new Request("http://localhost:3000/api/v1/occasions/1/freeze", {
      method: "POST",
      headers: { "x-csrf-token": "wrong-csrf" },
    });
    expect(() => assertCsrf(wrongReq, "expected-csrf")).toThrow(AppError);
  });

  it("rejects oversized JSON bodies with 413 TOO_LARGE", async () => {
    const bigPayload = JSON.stringify({ title: "a".repeat(9000) });
    const req = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: bigPayload,
    });
    try {
      await parseJsonBody(req, z.object({ title: z.string() }), 8_192);
      expect.unreachable("expected 413");
    } catch (err) {
      expect((err as AppError).status).toBe(413);
      expect((err as AppError).code).toBe("TOO_LARGE");
    }
  });

  it("emits 429 RATE_LIMITED with integer Retry-After header", async () => {
    const key = `test-rate-${Date.now()}`;
    enforceRateLimit(key, 1, 30_000);

    let thrown: unknown;
    try {
      enforceRateLimit(key, 1, 30_000);
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(AppError);
    expect((thrown as AppError).status).toBe(429);
    expect((thrown as AppError).code).toBe("RATE_LIMITED");

    const res = errorResponse(thrown, "11111111-1111-4111-8111-111111111111");
    expect(res.status).toBe(429);
    const retryAfter = Number(res.headers.get("retry-after"));
    expect(Number.isInteger(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThanOrEqual(1);
  });

  it("blocks POST /occasions and POST /invites/redeem with 409 when an unrelated active session exists (T49)", async () => {
    const assertNoActiveSpy = vi
      .spyOn(
        authModule as unknown as {
          assertNoActiveSession: (request: Request) => Promise<void>;
        },
        "assertNoActiveSession",
      )
      .mockRejectedValue(
        new AppError(409, "CONFLICT", "Active session already exists."),
      );

    const createSpy = vi.spyOn(occasionsService, "createOccasion");
    const redeemSpy = vi.spyOn(occasionsService, "redeemInvite");

    const createReq = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        cookie: "allin_session=existing-active-session",
      },
      body: JSON.stringify({
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 2,
        startAt: "2026-12-19T19:00:00+05:30",
        approvedContext: true,
        adultConsent: true,
        mode: "FIXTURE",
      }),
    });
    const createRes = await postOccasions(createReq);
    expect(createRes.status).toBe(409);
    expect(createSpy).not.toHaveBeenCalled();

    const redeemReq = new Request("http://localhost:3000/api/v1/invites/redeem", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        cookie: "allin_session=existing-active-session",
      },
      body: JSON.stringify({
        token: "invite-token-123456",
        adultConsent: true,
      }),
    });
    const redeemRes = await postRedeem(redeemReq);
    expect(redeemRes.status).toBe(409);
    expect(redeemSpy).not.toHaveBeenCalled();
    expect(assertNoActiveSpy).toHaveBeenCalledTimes(2);
  });
});
