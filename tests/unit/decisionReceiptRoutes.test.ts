import { describe, it, expect, vi, afterEach } from "vitest";
import * as decisionRoute from "@/app/api/v1/occasions/[id]/proposals/[planId]/decision/route";
import * as simReceiptRoute from "@/app/api/v1/occasions/[id]/sim-receipt/route";
import * as receiptRoute from "@/app/api/v1/occasions/[id]/receipt/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const PLAN_ID = "66666666-6666-4666-8666-666666666666";
const RECEIPT_ID = "77777777-7777-4777-8777-777777777777";
const IDEM_KEY = "88888888-8888-4888-8888-888888888888";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("Decision, sim-receipt, and receipt OpenAPI routes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /proposals/:planId/decision validates expectedRev + planId and returns { data: DecisionResult, requestId }", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    const consentSpy = vi
      .spyOn(occasionsService, "submitConsent")
      .mockResolvedValueOnce({
        decision: "ACCEPT",
        state: "READY_SIM",
        rev: 4,
        allAccepted: true,
      } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/proposals/${PLAN_ID}/decision`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_decide_01",
        },
        body: JSON.stringify({ expectedRev: 4, decision: "ACCEPT" }),
      },
    );

    const res = await decisionRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID, planId: PLAN_ID }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: {
        state: "READY_SIM",
        rev: 4,
        decision: "ACCEPT",
      },
      requestId: "req_decide_01",
    });
    expect(consentSpy).toHaveBeenCalledTimes(1);
  });

  it("POST /sim-receipt validates SimRequest + UUID Idempotency-Key and returns 201 on create / 200 on replay", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValue({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const receiptPayload = {
      receiptId: RECEIPT_ID,
      reference: "SIM-77777777",
      mode: "FIXTURE" as const,
      simulated: true as const,
      superseded: false,
      venueLabel: "Green Bowl Kitchen (Fixture)",
      startAt: "2026-12-19T19:00:00.000Z",
      createdAt: "2026-12-19T12:00:00.000Z",
      idempotentReplay: false,
    };

    vi.spyOn(occasionsService, "issueSimulatedReceipt")
      .mockResolvedValueOnce(receiptPayload as never)
      .mockResolvedValueOnce({
        ...receiptPayload,
        idempotentReplay: true,
      } as never);

    const makeReq = (reqId: string) =>
      new Request(
        `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/sim-receipt`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            host: "localhost:3000",
            origin: "http://localhost:3000",
            "x-csrf-token": CSRF,
            "idempotency-key": IDEM_KEY,
            "x-request-id": reqId,
          },
          body: JSON.stringify({ expectedRev: 4, planId: PLAN_ID }),
        },
      );

    const res1 = await simReceiptRoute.POST(makeReq("req_sim_01"), {
      params: Promise.resolve({ id: OCCASION_ID }),
    });
    expect(res1.status).toBe(201);
    const body1 = await res1.json();
    expect(body1.requestId).toBe("req_sim_01");
    expect(body1.data).toEqual({
      receiptId: RECEIPT_ID,
      reference: "SIM-77777777",
      mode: "FIXTURE",
      simulated: true,
      superseded: false,
      venueLabel: "Green Bowl Kitchen (Fixture)",
      startAt: "2026-12-19T19:00:00.000Z",
      createdAt: "2026-12-19T12:00:00.000Z",
    });

    const res2 = await simReceiptRoute.POST(makeReq("req_sim_02"), {
      params: Promise.resolve({ id: OCCASION_ID }),
    });
    expect(res2.status).toBe(200);
  });

  it("GET /receipt returns { data: Receipt | null, requestId } safely without 404 when empty", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    vi.spyOn(occasionsService, "getSimulatedReceipt").mockResolvedValueOnce(
      null as never,
    );

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/receipt`,
      { headers: { "x-request-id": "req_rec_get_01" } },
    );

    const res = await receiptRoute.GET(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: null,
      requestId: "req_rec_get_01",
    });
  });
});
