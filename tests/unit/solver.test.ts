import { describe, it, expect } from "vitest";
import { solveOccasionPlan } from "@/domains/planning/solver";
import {
  conjunction,
  evaluateCandidate,
  evaluateFeasibility,
} from "@/domains/planning/feasibility";
import type {
  CandidateInput,
  FactRecord,
  MemberKernelInput,
  SolverSnapshot,
} from "@/domains/planning/types";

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

describe("Three-valued feasibility kernel (PASS/FAIL/UNKNOWN)", () => {
  const clockIso = "2026-12-19T05:30:00Z"; // 11:00 IST
  const eventExpiryIso = "2026-12-19T12:00:00Z"; // 17:30 IST
  const observedIso = "2026-12-19T05:00:00Z";
  const factExpiryIso = "2026-12-19T10:00:00Z";
  const applicableDate = "2026-12-19";

  function makeFact(
    factId: string,
    kind: FactRecord["kind"],
    payload: Record<string, unknown>,
    overrides: Partial<FactRecord> = {},
  ): FactRecord {
    return {
      factId,
      kind,
      source: "FIXTURE",
      observedAt: observedIso,
      expiresAt: factExpiryIso,
      applicableDate,
      contestFlag: false,
      payload,
      ...overrides,
    };
  }

  function makeMember(
    memberId: string,
    budgetPaise: number,
    overrides: Partial<MemberKernelInput> = {},
  ): MemberKernelInput {
    return {
      memberId,
      version: 1,
      confirmed: true,
      permitted: true,
      budgetPaise,
      acceptedMealTypes: ["VEGETARIAN"],
      restrictions: ["VEGETARIAN_ONLY"],
      preferredTags: [],
      windowStart: "2026-12-19T06:00:00Z", // 11:30 IST
      windowEnd: "2026-12-19T10:00:00Z", // 15:30 IST
      returnBy: null,
      outboundUpperMin: 30,
      returnUpperMin: 30,
      transportUpperPaise: 0,
      ...overrides,
    };
  }

  function makeBistroA(overrides: Partial<CandidateInput> = {}): CandidateInput {
    return {
      venueId: "bistro-a",
      venueName: "Bistro A",
      slotId: "slot-a-1230",
      slotStart: "2026-12-19T07:00:00Z", // 12:30 IST
      durationMin: 60,
      bufferMin: 15,
      slotFact: makeFact("fact-slot-a", "SLOT", { available: true }),
      capacityFact: makeFact("fact-cap-a", "CAPACITY", { maxCapacity: 6 }),
      routeFact: makeFact("fact-route-a", "ROUTE", {
        outboundUpperMin: 30,
        returnUpperMin: 60,
        travelPaise: 4000,
      }),
      bundles: [
        {
          bundleId: "bundle-a-veg",
          name: "Veg Thali",
          completeMeal: true,
          mealType: "VEGETARIAN",
          tags: ["SOUTH_INDIAN"],
          menuFact: makeFact("fact-menu-a", "MENU", { completeMeal: true }),
          chargeFact: makeFact("fact-charge-a", "CHARGE", {
            mealPaise: 19900,
            taxPaise: 0,
            mandatoryFeePaise: 0,
            bookingPaise: 0,
          }),
          dietFact: makeFact("fact-diet-a", "DIET", {
            verifiedRestrictions: ["VEGETARIAN_ONLY", "NO_EGG"],
            hasCrossContactWarning: false,
          }),
        },
      ],
      ...overrides,
    };
  }

  function makeSnapshot(
    members: MemberKernelInput[],
    candidates: CandidateInput[],
    overrides: Partial<SolverSnapshot> = {},
  ): SolverSnapshot {
    return {
      nowIso: clockIso,
      eventExpiryIso,
      intendedDate: applicableDate,
      members,
      candidates,
      ...overrides,
    };
  }

  const canonicalMembers = () => [
    makeMember("m1", 25000),
    makeMember("m2", 30000),
    makeMember("m3", 35000),
    makeMember("m4", 50000),
    makeMember("m5", 60000),
    makeMember("m6", 80000),
  ];

  it("evaluates 3-valued conjunction with FAIL dominating UNKNOWN dominating PASS", () => {
    expect(conjunction(["PASS", "PASS"])).toBe("PASS");
    expect(conjunction(["PASS", "UNKNOWN"])).toBe("UNKNOWN");
    expect(conjunction(["PASS", "UNKNOWN", "FAIL"])).toBe("FAIL");
  });

  it("classifies canonical Bistro A (₹239) as PASS across all 6 members", () => {
    const res = evaluateCandidate(makeSnapshot(canonicalMembers(), [makeBistroA()]), makeBistroA());
    expect(res.status).toBe("PASS");
    expect(res.memberResults.every((m) => m.status === "PASS")).toBe(true);
    expect(res.memberResults[0]?.bestBundle?.totalCostPaise).toBe(23900);
  });

  it("classifies Bistro A as FAIL when price bumps to ₹299 and first cap is ₹250", () => {
    const expensive = makeBistroA({
      bundles: [
        {
          ...makeBistroA().bundles[0]!,
          chargeFact: makeFact("fact-charge-a-299", "CHARGE", {
            mealPaise: 25900,
            taxPaise: 0,
            mandatoryFeePaise: 0,
            bookingPaise: 0,
          }),
        },
      ],
    });
    const res = evaluateCandidate(makeSnapshot(canonicalMembers(), [expensive]), expensive);
    expect(res.status).toBe("FAIL");
  });

  it("returns UNKNOWN when tax is missing (never defaulted to 0)", () => {
    const missingTax = makeBistroA({
      bundles: [
        {
          ...makeBistroA().bundles[0]!,
          chargeFact: makeFact("fact-charge-no-tax", "CHARGE", {
            mealPaise: 19900,
            taxPaise: null,
            mandatoryFeePaise: 0,
            bookingPaise: 0,
          }),
        },
      ],
    });
    const res = evaluateCandidate(makeSnapshot(canonicalMembers(), [missingTax]), missingTax);
    expect(res.status).toBe("UNKNOWN");
  });

  it("returns UNKNOWN when capacity fact is missing or null", () => {
    const missingCap = makeBistroA({ capacityFact: null });
    const res = evaluateCandidate(makeSnapshot(canonicalMembers(), [missingCap]), missingCap);
    expect(res.status).toBe("UNKNOWN");
  });

  it("returns FAIL when capacity is smaller than roster size", () => {
    const smallCap = makeBistroA({
      capacityFact: makeFact("fact-cap-5", "CAPACITY", { maxCapacity: 5 }),
    });
    const res = evaluateCandidate(makeSnapshot(canonicalMembers(), [smallCap]), smallCap);
    expect(res.status).toBe("FAIL");
  });

  it("returns UNKNOWN when a fact is contested or expired at now === expiresAt", () => {
    const contested = makeBistroA({
      slotFact: makeFact("fact-slot-contested", "SLOT", { available: true }, { contestFlag: true }),
    });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [contested]), contested).status,
    ).toBe("UNKNOWN");

    const expiredAtBoundary = makeBistroA({
      slotFact: makeFact("fact-slot-exp", "SLOT", { available: true }, { expiresAt: clockIso }),
    });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [expiredAtBoundary]), expiredAtBoundary)
        .status,
    ).toBe("UNKNOWN");
  });

  it("returns UNKNOWN when event itself is expired", () => {
    const res = evaluateCandidate(
      makeSnapshot(canonicalMembers(), [makeBistroA()], { eventExpiryIso: clockIso }),
      makeBistroA(),
    );
    expect(res.status).toBe("UNKNOWN");
  });

  it("returns UNKNOWN when bookingPaise is non-zero (paid/redeemable excluded in P0)", () => {
    const paidBooking = makeBistroA({
      bundles: [
        {
          ...makeBistroA().bundles[0]!,
          chargeFact: makeFact("fact-charge-paid", "CHARGE", {
            mealPaise: 19900,
            taxPaise: 0,
            mandatoryFeePaise: 0,
            bookingPaise: 100,
          }),
        },
      ],
    });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [paidBooking]), paidBooking).status,
    ).toBe("UNKNOWN");
  });

  it("returns UNKNOWN when DIET proof is missing or member has OTHER_UNVERIFIED restriction", () => {
    const noDiet = makeBistroA({
      bundles: [{ ...makeBistroA().bundles[0]!, dietFact: null }],
    });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [noDiet]), noDiet).status,
    ).toBe("UNKNOWN");

    const membersWithUnverified = [
      makeMember("m1", 25000, { restrictions: ["OTHER_UNVERIFIED"] }),
      ...canonicalMembers().slice(1),
    ];
    expect(
      evaluateCandidate(makeSnapshot(membersWithUnverified, [makeBistroA()]), makeBistroA()).status,
    ).toBe("UNKNOWN");
  });

  it("returns UNKNOWN when ROUTE fact is missing and FAIL when departure or return misses bounds", () => {
    const noRoute = makeBistroA({ routeFact: null });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [noRoute]), noRoute).status,
    ).toBe("UNKNOWN");

    // Exact return boundary: 12:30 + 60 + 60 + 15 = 14:45 IST (09:15 UTC)
    const exactReturnMembers = canonicalMembers().map((m) => ({
      ...m,
      windowEnd: "2026-12-19T09:15:00Z",
    }));
    expect(
      evaluateCandidate(makeSnapshot(exactReturnMembers, [makeBistroA()]), makeBistroA()).status,
    ).toBe("PASS");

    const oneMinuteLate = canonicalMembers().map((m) => ({
      ...m,
      returnBy: "2026-12-19T09:14:00Z",
    }));
    expect(
      evaluateCandidate(makeSnapshot(oneMinuteLate, [makeBistroA()]), makeBistroA()).status,
    ).toBe("FAIL");
  });

  it("fails when outing crosses IST midnight", () => {
    const lateSlot = makeBistroA({
      slotStart: "2026-12-19T18:00:00Z", // 23:30 IST -> return next IST date
    });
    const lateMembers = canonicalMembers().map((m) => ({
      ...m,
      windowStart: "2026-12-19T16:00:00Z",
      windowEnd: "2026-12-20T01:00:00Z",
    }));
    expect(evaluateCandidate(makeSnapshot(lateMembers, [lateSlot]), lateSlot).status).toBe("FAIL");
  });

  it("enforces exact paise boundary, member transport upper bound, and rejects negative money", () => {
    const exactCap = [makeMember("m1", 23900), ...canonicalMembers().slice(1)];
    expect(evaluateCandidate(makeSnapshot(exactCap, [makeBistroA()]), makeBistroA()).status).toBe(
      "PASS",
    );

    const onePaiseOver = [makeMember("m1", 23899), ...canonicalMembers().slice(1)];
    expect(
      evaluateCandidate(makeSnapshot(onePaiseOver, [makeBistroA()]), makeBistroA()).status,
    ).toBe("FAIL");

    // Member transportUpperPaise (6000) > candidate travelPaise (4000) -> U = 25900 > 25000
    const higherMemberTransport = [
      makeMember("m1", 25000, { transportUpperPaise: 6000 }),
      ...canonicalMembers().slice(1),
    ];
    expect(
      evaluateCandidate(makeSnapshot(higherMemberTransport, [makeBistroA()]), makeBistroA()).status,
    ).toBe("FAIL");

    const negativeTax = makeBistroA({
      bundles: [
        {
          ...makeBistroA().bundles[0]!,
          chargeFact: makeFact("fact-charge-neg", "CHARGE", {
            mealPaise: 19900,
            taxPaise: -1,
            mandatoryFeePaise: 0,
            bookingPaise: 0,
          }),
        },
      ],
    });
    expect(
      evaluateCandidate(makeSnapshot(canonicalMembers(), [negativeTax]), negativeTax).status,
    ).toBe("FAIL");
  });

  it("handles permission false/null and reports NEEDS_EVIDENCE vs UNRESOLVED overall", () => {
    const denied = [makeMember("m1", 25000, { permitted: false }), ...canonicalMembers().slice(1)];
    expect(evaluateCandidate(makeSnapshot(denied, [makeBistroA()]), makeBistroA()).status).toBe(
      "FAIL",
    );

    const unknownPerm = [
      makeMember("m1", 25000, { permitted: null }),
      ...canonicalMembers().slice(1),
    ];
    expect(
      evaluateCandidate(makeSnapshot(unknownPerm, [makeBistroA()]), makeBistroA()).status,
    ).toBe("UNKNOWN");

    const noEvidence = evaluateFeasibility(
      makeSnapshot(canonicalMembers(), [makeBistroA({ capacityFact: null })]),
    );
    expect(noEvidence.status).toBe("NEEDS_EVIDENCE");

    const impossible = evaluateFeasibility(
      makeSnapshot(
        canonicalMembers().map((m) => ({ ...m, budgetPaise: 100 })),
        [makeBistroA()],
      ),
    );
    expect(impossible.status).toBe("UNRESOLVED");
  });

  it("is invariant to member roster ordering", () => {
    const forward = evaluateFeasibility(makeSnapshot(canonicalMembers(), [makeBistroA()]));
    const reversed = evaluateFeasibility(
      makeSnapshot([...canonicalMembers()].reverse(), [makeBistroA()]),
    );
    expect(reversed.status).toBe(forward.status);
    expect(reversed.passingCandidates.map((c) => c.candidate.venueId)).toEqual(
      forward.passingCandidates.map((c) => c.candidate.venueId),
    );
  });

  it("rejects snapshots exceeding hard bounds (12 members, 210 candidates, 20 bundles)", () => {
    const thirteenMembers = Array.from({ length: 13 }, (_, idx) =>
      makeMember(`m-${idx}`, 50000),
    );
    expect(() => evaluateFeasibility(makeSnapshot(thirteenMembers, [makeBistroA()]))).toThrow();
  });
});
