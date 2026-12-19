import { describe, it, expect, vi, afterEach } from "vitest";
import * as repairRoute from "@/app/api/v1/occasions/[id]/repair/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("POST /api/v1/occasions/[id]/repair", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("transitions STALE/UNRESOLVED/NEEDS_EVIDENCE back to READY_TO_PLAN for HOST", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const repairSpy = vi
      .spyOn(
        occasionsService as unknown as {
          repairOccasion: (
            occasionId: string,
            actorMemberId: string,
            expectedRev: number,
          ) => Promise<unknown>;
        },
        "repairOccasion",
      )
      .mockResolvedValueOnce({
        state: "READY_TO_PLAN",
        rev: 4,
      });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/repair`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_repair_01",
        },
        body: JSON.stringify({ expectedRev: 3 }),
      },
    );

    const res = await repairRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: { state: "READY_TO_PLAN", rev: 4 },
      requestId: "req_repair_01",
    });
    expect(repairSpy).toHaveBeenCalledWith(OCCASION_ID, MEMBER_ID, 3);
  });
});
