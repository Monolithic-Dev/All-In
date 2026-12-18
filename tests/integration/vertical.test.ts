import { describe, it, expect, afterAll } from "vitest";
import { closeDb } from "@/server/db";
import {
  createOccasion,
  getMeView,
  getSharedView,
  issueInvite,
  issueSimulatedReceipt,
  redeemInvite,
  registerFixtureEvidence,
  runSolve,
  submitConsent,
  upsertMyConstraints,
} from "@/domains/occasions/service";

describe("Phase 01 Vertical Slice Integration", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("runs create -> invite -> constraints -> evidence -> solve -> unanimous consent -> idempotent receipt", async () => {
    const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const host = await createOccasion({
      title: "Integration Dinner",
      areaLabel: "Indiranagar",
      targetSize: 2,
      startAt,
      originalLabel: "Integration Dinner",
      originalStart: startAt,
      approvedContext: true,
      adultConsent: true,
      mode: "FIXTURE",
    });

    const inv = await issueInvite(host.occasionId, host.memberId);
    const guest = await redeemInvite({
      token: inv.inviteToken,
      adultConsent: true,
    });

    const winStart = new Date().toISOString();
    const winEnd = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();

    await upsertMyConstraints(host.occasionId, host.memberId, {
      budgetMaxPaise: 60000,
      dietaryTags: ["veg"],
      timeWindowStartIso: winStart,
      timeWindowEndIso: winEnd,
      adultConsentConfirmed: true,
    });

    await upsertMyConstraints(guest.occasionId, guest.memberId, {
      budgetMaxPaise: 50000,
      dietaryTags: ["veg"],
      timeWindowStartIso: winStart,
      timeWindowEndIso: winEnd,
      adultConsentConfirmed: true,
    });

    const slotStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const slotEnd = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    await registerFixtureEvidence(host.occasionId, [
      {
        category: "MENU",
        evidenceRef: "fixture:menu:1",
        payload: {
          venueId: "v1",
          venueName: "Green Bowl",
          mealId: "m1",
          mealName: "Veg Bowl",
          basePricePaise: 35000,
          dietaryTags: ["veg"],
        },
      },
      {
        category: "CHARGE",
        evidenceRef: "fixture:charge:1",
        payload: { compulsoryFeePaise: 5000 },
      },
      {
        category: "SLOT",
        evidenceRef: "fixture:slot:1",
        payload: { slotStartIso: slotStart, slotEndIso: slotEnd },
      },
      {
        category: "CAPACITY",
        evidenceRef: "fixture:cap:1",
        payload: { maxCapacity: 4 },
      },
    ]);

    const solved = await runSolve(host.occasionId);
    expect(solved.status).toBe("FEASIBLE");

    // Shared view must never leak private budgets, confirmedInputCount, or approvalCounts
    const shared = await getSharedView(host.occasionId);
    expect(shared.occasionId).toBe(host.occasionId);
    expect(shared.rosterSize).toBe(2);
    expect("confirmedInputCount" in shared).toBe(false);
    expect("approvalCounts" in shared).toBe(false);
    expect(JSON.stringify(shared)).not.toContain("60000");
    expect(JSON.stringify(shared)).not.toContain("50000");

    // Me view returns own assignment
    const guestMe = await getMeView(guest.occasionId, guest.memberId);
    expect(guestMe.myAssignment?.totalCostPaise).toBe(40000);

    // Unanimous consent
    await submitConsent(host.occasionId, host.memberId, solved.rev, "ACCEPT");
    const c2 = await submitConsent(
      guest.occasionId,
      guest.memberId,
      solved.rev,
      "ACCEPT",
    );
    expect(c2.allAccepted).toBe(true);
    expect(c2.state).toBe("READY_SIM");

    // Idempotent simulated receipt
    const r1 = await issueSimulatedReceipt(
      host.occasionId,
      host.memberId,
      "idem-key-12345",
    );
    expect(r1.reference).toMatch(/^SIM-/);
    expect(r1.idempotentReplay).toBe(false);

    const r2 = await issueSimulatedReceipt(
      host.occasionId,
      host.memberId,
      "idem-key-12345",
    );
    expect(r2.reference).toBe(r1.reference);
    expect(r2.idempotentReplay).toBe(true);
  });
});
