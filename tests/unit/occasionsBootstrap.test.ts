import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import * as occasionsRoute from "@/app/api/v1/occasions/route";
import { POST as postRedeem } from "@/app/api/v1/invites/redeem/route";
import * as occasionByIdRoute from "@/app/api/v1/occasions/[id]/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";
import { deriveCsrfToken } from "@/server/security/crypto";
import { resetEnvCache } from "@/server/env";
import { AppError } from "@/server/http/response";

const VALID_OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const VALID_MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const VALID_SESSION_ID = "33333333-3333-4333-8333-333333333333";

describe("Occasion create, invite redeem, and Shared DTO contract", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    resetEnvCache();
    process.env = {
      ...originalEnv,
      DATABASE_URL: "postgresql://localhost:5432/test",
      APP_ENCRYPTION_KEY: "a".repeat(64),
      APP_HMAC_KEY: "b".repeat(64),
      ALLIN_CSRF_KEY: "c".repeat(64),
      APP_KEY_ID: "test-v1",
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = originalEnv;
    resetEnvCache();
  });

  it("does not expose an unauthenticated GET /api/v1/occasions list handler (T07/I04)", () => {
    expect("GET" in occasionsRoute).toBe(false);
  });

  it("derives deterministic CSRF token bound to ALLIN_CSRF_KEY and distinct from session token", () => {
    const csrf1 = deriveCsrfToken("raw-session-token-123");
    const csrf2 = deriveCsrfToken("raw-session-token-123");
    const csrfOther = deriveCsrfToken("raw-session-token-456");

    expect(csrf1).toBe(csrf2);
    expect(csrf1).not.toBe("raw-session-token-123");
    expect(csrf1).not.toBe(csrfOther);
    expect(csrf1.length).toBeGreaterThanOrEqual(32);
  });

  it("computes expiresAt = min(created + 24h, start + 2h) and rejects elapsed start windows", () => {
    const computeOccasionExpiresAt = (
      occasionsService as unknown as {
        computeOccasionExpiresAt?: (now: Date, startAt: Date) => Date;
      }
    ).computeOccasionExpiresAt;

    expect(typeof computeOccasionExpiresAt).toBe("function");

    const now = new Date("2026-12-18T10:00:00.000Z");
    const nearStart = new Date("2026-12-18T12:00:00.000Z");
    const farStart = new Date("2026-12-20T12:00:00.000Z");
    const elapsedStart = new Date("2026-12-18T07:00:00.000Z");

    expect(computeOccasionExpiresAt!(now, nearStart).toISOString()).toBe(
      "2026-12-18T14:00:00.000Z",
    );
    expect(computeOccasionExpiresAt!(now, farStart).toISOString()).toBe(
      "2026-12-19T10:00:00.000Z",
    );
    expect(() => computeOccasionExpiresAt!(now, elapsedStart)).toThrow(AppError);
  });

  it("POST /api/v1/occasions validates OpenAPI Create schema and returns 201 Boot envelope", async () => {
    const createSpy = vi
      .spyOn(occasionsService, "createOccasion")
      .mockResolvedValueOnce({
        occasionId: VALID_OCCASION_ID,
        memberId: VALID_MEMBER_ID,
        rev: 1,
        csrf: "csrf_token_abc1234567890",
        role: "HOST",
        sessionToken: "raw-session-token-xyz",
        expiresAt: "2026-12-19T10:00:00.000Z",
      } as never);

    const req = new Request("http://localhost:3000/api/v1/occasions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "x-request-id": "req_create_01",
      },
      body: JSON.stringify({
        title: "Team Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        startAt: "2026-12-18T19:00:00+05:30",
        originalLabel: "Team Dinner",
        originalStart: "2026-12-18T19:00:00+05:30",
        approvedContext: true,
        adultConsent: true,
        mode: "FIXTURE",
      }),
    });

    const res = await occasionsRoute.POST(req);
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("set-cookie")).toContain("allin_session=raw-session-token-xyz");

    const body = await res.json();
    expect(body).toEqual({
      data: {
        occasionId: VALID_OCCASION_ID,
        memberId: VALID_MEMBER_ID,
        rev: 1,
        csrf: "csrf_token_abc1234567890",
      },
      requestId: "req_create_01",
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it("POST /api/v1/occasions rejects missing adultConsent, non-FIXTURE mode, or extra fields", async () => {
    const createSpy = vi.spyOn(occasionsService, "createOccasion");

    const badPayloads = [
      {
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        startAt: "2026-12-18T19:00:00+05:30",
        approvedContext: true,
        adultConsent: false,
        mode: "FIXTURE",
      },
      {
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        startAt: "2026-12-18T19:00:00+05:30",
        approvedContext: true,
        adultConsent: true,
        mode: "LIVE",
      },
      {
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        startAt: "2026-12-18T19:00:00",
        approvedContext: true,
        adultConsent: true,
        mode: "FIXTURE",
      },
      {
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        startAt: "2026-12-18T19:00:00+05:30",
        approvedContext: true,
        adultConsent: true,
        mode: "FIXTURE",
        unexpectedExtra: true,
      },
    ];

    for (const payload of badPayloads) {
      const req = new Request("http://localhost:3000/api/v1/occasions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify(payload),
      });
      const res = await occasionsRoute.POST(req);
      expect(res.status).toBe(400);
    }
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("POST /api/v1/invites/redeem requires token and adultConsent=true and returns 201 Boot envelope", async () => {
    const redeemSpy = vi
      .spyOn(occasionsService, "redeemInvite")
      .mockResolvedValueOnce({
        occasionId: VALID_OCCASION_ID,
        memberId: VALID_MEMBER_ID,
        rev: 2,
        csrf: "csrf_guest_token_123456",
        role: "MEMBER",
        sessionToken: "raw-guest-session-xyz",
        expiresAt: "2026-12-19T10:00:00.000Z",
      } as never);

    const badReq = new Request("http://localhost:3000/api/v1/invites/redeem", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        token: "invite-token-value-12345",
        adultConsent: false,
      }),
    });
    const badRes = await postRedeem(badReq);
    expect(badRes.status).toBe(400);
    expect(redeemSpy).not.toHaveBeenCalled();

    const goodReq = new Request("http://localhost:3000/api/v1/invites/redeem", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "x-request-id": "req_redeem_01",
      },
      body: JSON.stringify({
        token: "invite-token-value-12345",
        adultConsent: true,
      }),
    });
    const goodRes = await postRedeem(goodReq);
    expect(goodRes.status).toBe(201);
    expect(goodRes.headers.get("set-cookie")).toContain("allin_session=raw-guest-session-xyz");
    expect(await goodRes.json()).toEqual({
      data: {
        occasionId: VALID_OCCASION_ID,
        memberId: VALID_MEMBER_ID,
        rev: 2,
        csrf: "csrf_guest_token_123456",
      },
      requestId: "req_redeem_01",
    });
  });

  it("GET /api/v1/occasions/:id returns strict OpenAPI Shared DTO with zero leaked counts", async () => {
    const getHandler = (
      occasionByIdRoute as unknown as {
        GET?: (
          request: Request,
          context: { params: Promise<{ id: string }> },
        ) => Promise<Response>;
      }
    ).GET;

    expect(typeof getHandler).toBe("function");

    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: VALID_SESSION_ID,
      occasionId: VALID_OCCASION_ID,
      memberId: VALID_MEMBER_ID,
      role: "HOST",
      csrf: "csrf_test_token",
    });

    vi.spyOn(occasionsService, "getSharedView").mockResolvedValueOnce({
      occasionId: VALID_OCCASION_ID,
      rev: 1,
      state: "COLLECTING",
      mode: "FIXTURE",
      rosterSize: 2,
      expiresAt: "2026-12-19T10:00:00.000Z",
      title: "Team Dinner",
      areaLabel: "Indiranagar",
      targetSize: 4,
      startAt: "2026-12-18T19:00:00.000Z",
      originalLabel: "Team Dinner",
      originalStart: "2026-12-18T19:00:00.000Z",
    } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}`,
      { headers: { "x-request-id": "req_shared_01" } },
    );
    const res = await getHandler!(req, {
      params: Promise.resolve({ id: VALID_OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.requestId).toBe("req_shared_01");
    expect(Object.keys(body.data).sort()).toEqual([
      "areaLabel",
      "expiresAt",
      "mode",
      "occasionId",
      "originalLabel",
      "originalStart",
      "rev",
      "rosterSize",
      "startAt",
      "state",
      "targetSize",
      "title",
    ]);
    expect("confirmedInputCount" in body.data).toBe(false);
    expect("approvalCounts" in body.data).toBe(false);
    expect("budgetPaise" in body.data).toBe(false);
  });

  it("toSharedDto emits strictly allowlisted Shared fields and omits input/approval counts", () => {
    const toSharedDto = (
      occasionsService as unknown as {
        toSharedDto?: (
          occ: {
            id: string;
            rev: number;
            state: "COLLECTING";
            mode: "FIXTURE";
            expiresAt: Date;
            title: string;
            areaLabel: string;
            targetSize: number;
            plannedStart: Date;
            originalLabel: string | null;
            originalStart: Date | null;
          },
          rosterSize: number,
        ) => Record<string, unknown>;
      }
    ).toSharedDto;

    expect(typeof toSharedDto).toBe("function");
    const dto = toSharedDto!(
      {
        id: VALID_OCCASION_ID,
        rev: 3,
        state: "COLLECTING",
        mode: "FIXTURE",
        expiresAt: new Date("2026-12-19T10:00:00.000Z"),
        title: "Team Dinner",
        areaLabel: "Indiranagar",
        targetSize: 4,
        plannedStart: new Date("2026-12-18T13:30:00.000Z"),
        originalLabel: null,
        originalStart: null,
      },
      2,
    );

    expect(dto).toEqual({
      occasionId: VALID_OCCASION_ID,
      rev: 3,
      state: "COLLECTING",
      mode: "FIXTURE",
      rosterSize: 2,
      expiresAt: "2026-12-19T10:00:00.000Z",
      title: "Team Dinner",
      areaLabel: "Indiranagar",
      targetSize: 4,
      startAt: "2026-12-18T13:30:00.000Z",
      originalLabel: null,
      originalStart: null,
    });
    expect("confirmedInputCount" in dto).toBe(false);
    expect("approvalCounts" in dto).toBe(false);
  });
});
