import { describe, it, expect, vi, afterEach } from "vitest";
import * as meRoute from "@/app/api/v1/occasions/[id]/me/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";

const VALID_OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const VALID_MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const VALID_SESSION_ID = "33333333-3333-4333-8333-333333333333";
const VALID_CSRF = "csrf_valid_token_1234567890abcdef";

function validSaveInput(overrides: Record<string, unknown> = {}) {
  return {
    expectedRev: 1,
    budgetPaise: 60000,
    acceptedMealTypes: ["VEGETARIAN"],
    restrictions: ["VEGETARIAN_ONLY"],
    preferredTags: ["SOUTH_INDIAN"],
    windowStart: "2026-12-18T18:00:00+05:30",
    windowEnd: "2026-12-18T21:00:00+05:30",
    returnBy: "2026-12-18T22:00:00+05:30",
    outboundUpperMin: 30,
    returnUpperMin: 30,
    transportUpperPaise: 15000,
    permitted: true,
    confirmed: true,
    ...overrides,
  };
}

describe("Private input (/me) and host roster freeze (/freeze) contracts", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /api/v1/occasions/:id/me returns OpenAPI Me envelope with csrf and expectedRev", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: VALID_SESSION_ID,
      occasionId: VALID_OCCASION_ID,
      memberId: VALID_MEMBER_ID,
      role: "HOST",
      csrf: VALID_CSRF,
    } as never);

    vi.spyOn(occasionsService, "getMeView").mockResolvedValueOnce({
      memberId: VALID_MEMBER_ID,
      role: "HOST",
      csrf: VALID_CSRF,
      expectedRev: 1,
      input: null,
      decision: null,
    } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}/me`,
      { headers: { "x-request-id": "req_me_get_01" } },
    );
    const res = await meRoute.GET(req, {
      params: Promise.resolve({ id: VALID_OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      data: {
        memberId: VALID_MEMBER_ID,
        role: "HOST",
        csrf: VALID_CSRF,
        expectedRev: 1,
        input: null,
        decision: null,
      },
      requestId: "req_me_get_01",
    });
  });

  it("PUT /api/v1/occasions/:id/me requires X-CSRF-Token and validates full SaveInput schema", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValue({
      sessionId: VALID_SESSION_ID,
      occasionId: VALID_OCCASION_ID,
      memberId: VALID_MEMBER_ID,
      role: "MEMBER",
      csrf: VALID_CSRF,
    } as never);

    const upsertSpy = vi
      .spyOn(occasionsService, "upsertMyConstraints")
      .mockResolvedValue({
        rev: 1,
        input: validSaveInput(),
      } as never);

    // Missing CSRF header -> 403
    const noCsrfReq = new Request(
      `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}/me`,
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify(validSaveInput()),
      },
    );
    const noCsrfRes = await meRoute.PUT(noCsrfReq, {
      params: Promise.resolve({ id: VALID_OCCASION_ID }),
    });
    expect(noCsrfRes.status).toBe(403);
    expect(upsertSpy).not.toHaveBeenCalled();

    // Invalid payloads -> 400
    const badPayloads = [
      validSaveInput({ confirmed: false }),
      validSaveInput({ acceptedMealTypes: [] }),
      validSaveInput({ acceptedMealTypes: ["VEGETARIAN", "VEGETARIAN"] }),
      validSaveInput({ outboundUpperMin: 241 }),
      validSaveInput({ extraField: "nope" }),
    ];
    for (const payload of badPayloads) {
      const badReq = new Request(
        `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}/me`,
        {
          method: "PUT",
          headers: {
            "content-type": "application/json",
            host: "localhost:3000",
            origin: "http://localhost:3000",
            "x-csrf-token": VALID_CSRF,
          },
          body: JSON.stringify(payload),
        },
      );
      const badRes = await meRoute.PUT(badReq, {
        params: Promise.resolve({ id: VALID_OCCASION_ID }),
      });
      expect(badRes.status).toBe(400);
    }

    // Valid SaveInput -> 200 { data: { rev, input }, requestId }
    const goodReq = new Request(
      `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}/me`,
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": VALID_CSRF,
          "x-request-id": "req_me_put_01",
        },
        body: JSON.stringify(validSaveInput()),
      },
    );
    const goodRes = await meRoute.PUT(goodReq, {
      params: Promise.resolve({ id: VALID_OCCASION_ID }),
    });
    expect(goodRes.status).toBe(200);
    const body = await goodRes.json();
    expect(body.requestId).toBe("req_me_put_01");
    expect(body.data.rev).toBe(1);
    expect(upsertSpy).toHaveBeenCalledTimes(1);
  });

  it("POST /api/v1/occasions/:id/freeze enforces HOST + CSRF + expectedRev and returns Shared DTO", async () => {
    const freezeRoute = await import(
      "@/app/api/v1/occasions/[id]/freeze/route"
    ).catch(() => null);
    expect(freezeRoute).not.toBeNull();
    expect(typeof freezeRoute?.POST).toBe("function");

    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: VALID_SESSION_ID,
      occasionId: VALID_OCCASION_ID,
      memberId: VALID_MEMBER_ID,
      role: "HOST",
      csrf: VALID_CSRF,
    } as never);

    const freezeSpy = vi
      .spyOn(
        occasionsService as unknown as {
          freezeRoster: (
            occasionId: string,
            memberId: string,
            expectedRev: number,
          ) => Promise<unknown>;
        },
        "freezeRoster",
      )
      .mockResolvedValueOnce({
        occasionId: VALID_OCCASION_ID,
        rev: 2,
        state: "READY_TO_PLAN",
        mode: "FIXTURE",
        rosterSize: 3,
        expiresAt: "2026-12-19T10:00:00.000Z",
        title: "Dinner",
        areaLabel: "Indiranagar",
        targetSize: 3,
        startAt: "2026-12-18T19:00:00.000Z",
        originalLabel: null,
        originalStart: null,
      });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${VALID_OCCASION_ID}/freeze`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": VALID_CSRF,
          "x-request-id": "req_freeze_01",
        },
        body: JSON.stringify({ expectedRev: 1 }),
      },
    );
    const res = await freezeRoute!.POST(req, {
      params: Promise.resolve({ id: VALID_OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.requestId).toBe("req_freeze_01");
    expect(body.data.state).toBe("READY_TO_PLAN");
    expect(body.data.rev).toBe(2);
    expect(freezeSpy).toHaveBeenCalledWith(
      VALID_OCCASION_ID,
      VALID_MEMBER_ID,
      1,
    );
  });

  it("assertCanFreezeRoster rejects incomplete roster or missing inputs with identical generic error", () => {
    const assertCanFreezeRoster = (
      occasionsService as unknown as {
        assertCanFreezeRoster?: (params: {
          role: "HOST" | "MEMBER";
          expectedRev: number;
          actualRev: number;
          state: string;
          activeCount: number;
          targetSize: number;
          confirmedCount: number;
        }) => void;
      }
    ).assertCanFreezeRoster;

    expect(typeof assertCanFreezeRoster).toBe("function");

    // Non-host -> 403
    expect(() =>
      assertCanFreezeRoster!({
        role: "MEMBER",
        expectedRev: 1,
        actualRev: 1,
        state: "COLLECTING",
        activeCount: 3,
        targetSize: 3,
        confirmedCount: 3,
      }),
    ).toThrow(/host/i);

    // Incomplete roster vs missing inputs -> identical generic error without counts
    let msgIncompleteRoster = "";
    let msgMissingInputs = "";

    try {
      assertCanFreezeRoster!({
        role: "HOST",
        expectedRev: 1,
        actualRev: 1,
        state: "COLLECTING",
        activeCount: 2,
        targetSize: 4,
        confirmedCount: 2,
      });
    } catch (err) {
      msgIncompleteRoster = (err as Error).message;
    }

    try {
      assertCanFreezeRoster!({
        role: "HOST",
        expectedRev: 1,
        actualRev: 1,
        state: "COLLECTING",
        activeCount: 4,
        targetSize: 4,
        confirmedCount: 3,
      });
    } catch (err) {
      msgMissingInputs = (err as Error).message;
    }

    expect(msgIncompleteRoster.length).toBeGreaterThan(0);
    expect(msgIncompleteRoster).toBe(msgMissingInputs);
    expect(msgMissingInputs).not.toMatch(/\d/);

    // Complete -> does not throw
    expect(() =>
      assertCanFreezeRoster!({
        role: "HOST",
        expectedRev: 1,
        actualRev: 1,
        state: "COLLECTING",
        activeCount: 4,
        targetSize: 4,
        confirmedCount: 4,
      }),
    ).not.toThrow();
  });
});
