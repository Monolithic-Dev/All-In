import { describe, it, expect } from "vitest";
import { solveOccasionPlan } from "@/domains/planning/solver";

describe("Deterministic Solver Kernel", () => {
  const now = Date.now();
  const winStart = new Date(now).toISOString();
  const winEnd = new Date(now + 4 * 60 * 60 * 1000).toISOString();
  const slotStart = new Date(now + 60 * 60 * 1000).toISOString();
  const slotEnd = new Date(now + 2 * 60 * 60 * 1000).toISOString();

  const baseFacts = [
    {
      id: "f1",
      category: "MENU" as const,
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
      id: "f2",
      category: "CHARGE" as const,
      evidenceRef: "fixture:charge:1",
      payload: { compulsoryFeePaise: 5000 },
    },
    {
      id: "f3",
      category: "SLOT" as const,
      evidenceRef: "fixture:slot:1",
      payload: { slotStartIso: slotStart, slotEndIso: slotEnd },
    },
    {
      id: "f4",
      category: "CAPACITY" as const,
      evidenceRef: "fixture:cap:1",
      payload: { maxCapacity: 4 },
    },
  ];

  it("solves feasible two-member group with integer paise", () => {
    const res = solveOccasionPlan(
      [
        {
          memberId: "u1",
          budgetMaxPaise: 50000,
          dietaryTags: ["veg"],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
        {
          memberId: "u2",
          budgetMaxPaise: 45000,
          dietaryTags: [],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
      ],
      baseFacts,
    );

    expect(res.status).toBe("FEASIBLE");
    if (res.status === "FEASIBLE") {
      expect(res.assignments).toHaveLength(2);
      expect(res.assignments[0]?.totalCostPaise).toBe(40000);
    }
  });

  it("returns NEEDS_EVIDENCE when required facts are missing", () => {
    const res = solveOccasionPlan(
      [
        {
          memberId: "u1",
          budgetMaxPaise: 50000,
          dietaryTags: [],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
        {
          memberId: "u2",
          budgetMaxPaise: 50000,
          dietaryTags: [],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
      ],
      [baseFacts[0]!],
    );

    expect(res.status).toBe("NEEDS_EVIDENCE");
  });

  it("returns UNRESOLVED when budget is exceeded", () => {
    const res = solveOccasionPlan(
      [
        {
          memberId: "u1",
          budgetMaxPaise: 30000,
          dietaryTags: [],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
        {
          memberId: "u2",
          budgetMaxPaise: 50000,
          dietaryTags: [],
          timeWindowStartIso: winStart,
          timeWindowEndIso: winEnd,
          adultConsentConfirmed: true,
        },
      ],
      baseFacts,
    );

    expect(res.status).toBe("UNRESOLVED");
  });
});
