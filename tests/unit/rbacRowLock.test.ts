import { describe, it, expect, vi, afterEach } from "vitest";
import { POST as postInvites } from "@/app/api/v1/occasions/[id]/invites/route";
import { POST as postFreeze } from "@/app/api/v1/occasions/[id]/freeze/route";
import * as authModule from "@/server/http/auth";
import { AppError } from "@/server/http/response";

const OCCASION_A = "11111111-1111-4111-8111-111111111111";
const OCCASION_B = "99999999-9999-4999-8999-999999999999";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("HOST RBAC, cross-occasion 404, and row-lock enforcement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exports requireHost helper rejecting MEMBER role with 403 ACCESS_DENIED", () => {
    const requireHost = (
      authModule as unknown as {
        requireHost?: (actor: authModule.ActorContext) => void;
      }
    ).requireHost;

    expect(typeof requireHost).toBe("function");

    expect(() =>
      requireHost!({
        sessionId: SESSION_ID,
        occasionId: OCCASION_A,
        memberId: MEMBER_ID,
        role: "MEMBER",
        csrf: CSRF,
      }),
    ).toThrow(AppError);

    try {
      requireHost!({
        sessionId: SESSION_ID,
        occasionId: OCCASION_A,
        memberId: MEMBER_ID,
        role: "MEMBER",
        csrf: CSRF,
      });
    } catch (err) {
      expect((err as AppError).status).toBe(403);
    }

    expect(() =>
      requireHost!({
        sessionId: SESSION_ID,
        occasionId: OCCASION_A,
        memberId: MEMBER_ID,
        role: "HOST",
        csrf: CSRF,
      }),
    ).not.toThrow();
  });

  it("returns 403 when non-HOST calls POST /invites or POST /freeze", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValue({
      sessionId: SESSION_ID,
      occasionId: OCCASION_A,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    const invReq = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_A}/invites`,
      {
        method: "POST",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
        },
      },
    );
    const invRes = await postInvites(invReq, {
      params: Promise.resolve({ id: OCCASION_A }),
    });
    expect(invRes.status).toBe(403);

    const freezeReq = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_A}/freeze`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
        },
        body: JSON.stringify({ expectedRev: 1 }),
      },
    );
    const freezeRes = await postFreeze(freezeReq, {
      params: Promise.resolve({ id: OCCASION_A }),
    });
    expect(freezeRes.status).toBe(403);
  });

  it("assertActorInOccasion returns 404 NOT_FOUND for valid session belonging to another occasion (T07/T08)", () => {
    const assertActorInOccasion = (
      authModule as unknown as {
        assertActorInOccasion?: (
          actorOccasionId: string,
          requestedOccasionId: string,
        ) => void;
      }
    ).assertActorInOccasion;

    expect(typeof assertActorInOccasion).toBe("function");

    try {
      assertActorInOccasion!(OCCASION_A, OCCASION_B);
      expect.unreachable("expected 404");
    } catch (err) {
      expect((err as AppError).status).toBe(404);
      expect((err as AppError).code).toBe("NOT_FOUND");
    }

    expect(() => assertActorInOccasion!(OCCASION_A, OCCASION_A)).not.toThrow();
  });
});
