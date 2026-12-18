import { describe, it, expect, afterAll } from "vitest";
import { closeDb } from "@/server/db";
import {
  createOccasion,
  issueInvite,
  redeemInvite,
  registerFixtureEvidence,
  runSolve,
  submitConsent,
  upsertMyConstraints,
} from "@/domains/occasions/service";

describe("Phase 03 Changed-Price Repair & Stale Revision", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("rejects stale revision consent and repairs plan when price changes", async () => {
    const host = await createOccasion({
      title: "Repair Test Dinner",
      areaLabel: "Indiranagar",
      targetSize: 2,
      startAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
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
    const slotStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const slotEnd = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    await upsertMyConstraints(host.occasionId, host.memberId, {
      expectedRev: host.rev,
      budgetPaise: 45000,
      acceptedMealTypes: ["VEGETARIAN"],
      restrictions: ["VEGETARIAN_ONLY"],
      preferredTags: [],
      windowStart: winStart,
      windowEnd: winEnd,
      returnBy: null,
      outboundUpperMin: 30,
      returnUpperMin: 30,
      transportUpperPaise: 10000,
      permitted: true,
      confirmed: true,
    });

    await upsertMyConstraints(guest.occasionId, guest.memberId, {
      expectedRev: guest.rev,
      budgetPaise: 45000,
      acceptedMealTypes: ["VEGETARIAN"],
      restrictions: ["VEGETARIAN_ONLY"],
      preferredTags: [],
      windowStart: winStart,
      windowEnd: winEnd,
      returnBy: null,
      outboundUpperMin: 30,
      returnUpperMin: 30,
      transportUpperPaise: 10000,
      permitted: true,
      confirmed: true,
    });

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

    const s1 = await runSolve(host.occasionId);
    expect(s1.status).toBe("FEASIBLE");

    // Price increases above budget -> repair with cheaper fallback meal
    await registerFixtureEvidence(host.occasionId, [
      {
        category: "MENU",
        evidenceRef: "fixture:menu:1-updated",
        payload: {
          venueId: "v1",
          venueName: "Green Bowl",
          mealId: "m1",
          mealName: "Veg Bowl",
          basePricePaise: 50000,
          dietaryTags: ["veg"],
        },
      },
      {
        category: "MENU",
        evidenceRef: "fixture:menu:2-fallback",
        payload: {
          venueId: "v1",
          venueName: "Green Bowl",
          mealId: "m2",
          mealName: "Simple Dal Khichdi",
          basePricePaise: 30000,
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

    const s2 = await runSolve(host.occasionId);
    expect(s2.status).toBe("FEASIBLE");
    expect(s2.rev).toBe(s1.rev + 1);

    // Stale revision consent must be rejected
    await expect(
      submitConsent(host.occasionId, host.memberId, s1.rev, "ACCEPT"),
    ).rejects.toThrow(/Plan revision mismatch/);
  });
});
