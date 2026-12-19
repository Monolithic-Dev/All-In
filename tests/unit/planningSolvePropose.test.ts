import { describe, it, expect, vi, afterEach } from "vitest";
import * as evidenceBatchRoute from "@/app/api/v1/occasions/[id]/evidence/batch/route";
import * as solveRoute from "@/app/api/v1/occasions/[id]/solve/route";
import * as proposalsRoute from "@/app/api/v1/occasions/[id]/proposals/route";
import * as proposalMeRoute from "@/app/api/v1/occasions/[id]/proposal/me/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const BATCH_ID = "44444444-4444-4444-8444-444444444444";
const CANDIDATE_ID = "55555555-5555-4555-8555-555555555555";
const PLAN_ID = "66666666-6666-4666-8666-666666666666";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("Planning decoupling: evidence/batch, solve, proposals, and proposal/me", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /evidence/batch validates BatchRequest { expectedRev, fixtureRefs } and returns 201 BatchResult envelope", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const createBatchSpy = vi
      .spyOn(
        occasionsService as unknown as {
          createEvidenceBatch: (
            occasionId: string,
            expectedRev: number,
            fixtureRefs: string[],
          ) => Promise<unknown>;
        },
        "createEvidenceBatch",
      )
      .mockResolvedValueOnce({
        batchId: BATCH_ID,
        rev: 2,
        expiresAt: "2026-12-19T10:00:00.000Z",
      });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/evidence/batch`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_batch_01",
        },
        body: JSON.stringify({
          expectedRev: 2,
          fixtureRefs: ["fixture:menu:bowl-1", "fixture:slot:1"],
        }),
      },
    );

    const res = await evidenceBatchRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      data: {
        batchId: BATCH_ID,
        rev: 2,
        expiresAt: "2026-12-19T10:00:00.000Z",
      },
      requestId: "req_batch_01",
    });
    expect(createBatchSpy).toHaveBeenCalledWith(OCCASION_ID, 2, [
      "fixture:menu:bowl-1",
      "fixture:slot:1",
    ]);
  });

  it("POST /solve accepts { expectedRev, batchId } and returns <= 3 opaque candidates without auto-proposing", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const solveSpy = vi
      .spyOn(
        occasionsService as unknown as {
          solveCandidates: (
            occasionId: string,
            expectedRev: number,
            batchId: string,
          ) => Promise<unknown>;
        },
        "solveCandidates",
      )
      .mockResolvedValueOnce({
        state: "READY_TO_PLAN",
        rev: 3,
        candidates: [
          {
            candidateId: CANDIDATE_ID,
            venueLabel: "Green Bowl Kitchen (Fixture)",
            startAt: "2026-12-19T19:00:00.000Z",
            sourceMode: "FIXTURE",
            changeLabel: "Matches all constraints",
            validUntil: "2026-12-19T22:00:00.000Z",
          },
        ],
      });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/solve`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_solve_01",
        },
        body: JSON.stringify({ expectedRev: 2, batchId: BATCH_ID }),
      },
    );

    const res = await solveRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.requestId).toBe("req_solve_01");
    expect(body.data.candidates.length).toBeLessThanOrEqual(3);
    expect("planId" in body.data).toBe(false);
    expect(solveSpy).toHaveBeenCalledWith(OCCASION_ID, 2, BATCH_ID);
  });

  it("POST /proposals accepts { expectedRev, candidateId } and returns 201 ProposalResult envelope", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const proposeSpy = vi
      .spyOn(
        occasionsService as unknown as {
          proposeCandidate: (
            occasionId: string,
            actorMemberId: string,
            expectedRev: number,
            candidateId: string,
          ) => Promise<unknown>;
        },
        "proposeCandidate",
      )
      .mockResolvedValueOnce({
        planId: PLAN_ID,
        rev: 4,
        validUntil: "2026-12-19T22:00:00.000Z",
        state: "PLAN_PROPOSED",
      });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/proposals`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_propose_01",
        },
        body: JSON.stringify({ expectedRev: 3, candidateId: CANDIDATE_ID }),
      },
    );

    const res = await proposalsRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      data: {
        planId: PLAN_ID,
        rev: 4,
        validUntil: "2026-12-19T22:00:00.000Z",
        state: "PLAN_PROPOSED",
      },
      requestId: "req_propose_01",
    });
    expect(proposeSpy).toHaveBeenCalledWith(
      OCCASION_ID,
      MEMBER_ID,
      3,
      CANDIDATE_ID,
    );
  });

  it("GET /proposal/me returns OpenAPI OwnProposal | null inside { data, requestId }", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    vi.spyOn(
      occasionsService as unknown as {
        getOwnProposalView: (
          occasionId: string,
          memberId: string,
        ) => Promise<unknown>;
      },
      "getOwnProposalView",
    ).mockResolvedValueOnce(null);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/proposal/me`,
      { headers: { "x-request-id": "req_own_prop_01" } },
    );
    const res = await proposalMeRoute.GET(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: null,
      requestId: "req_own_prop_01",
    });
  });
});
