import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  scorePreferenceTags,
  rankFeasibleCandidates,
  type OriginalIntent,
} from "@/domains/planning/rank";
import type {
  BundleInput,
  CandidateInput,
  FactRecord,
  MemberKernelInput,
  PreferredTag,
  SolverSnapshot,
} from "@/domains/planning/types";

const CLOCK_ISO = "2026-12-19T05:30:00Z";
const EVENT_EXPIRY_ISO = "2026-12-19T12:00:00Z";
const OBSERVED_ISO = "2026-12-19T05:00:00Z";
const FACT_EXPIRY_ISO = "2026-12-19T10:00:00Z";
const INTENDED_DATE = "2026-12-19";

function makeFact(
  factId: string,
  kind: FactRecord["kind"],
  payload: Record<string, unknown>,
  expiresAt = FACT_EXPIRY_ISO,
): FactRecord {
  return {
    factId,
    kind,
    source: "FIXTURE",
    observedAt: OBSERVED_ISO,
    expiresAt,
    applicableDate: INTENDED_DATE,
    contestFlag: false,
    payload,
  };
}

function makeMember(
  memberId: string,
  budgetPaise: number,
  preferredTags: PreferredTag[] = [],
): MemberKernelInput {
  return {
    memberId,
    version: 1,
    confirmed: true,
    permitted: true,
    budgetPaise,
    acceptedMealTypes: ["VEGETARIAN"],
    restrictions: ["VEGETARIAN_ONLY"],
    preferredTags,
    windowStart: "2026-12-19T06:00:00Z",
    windowEnd: "2026-12-19T10:30:00Z",
    returnBy: null,
    outboundUpperMin: 30,
    returnUpperMin: 30,
    transportUpperPaise: 0,
  };
}

function makeBundle(
  bundleId: string,
  mealPaise: number,
  tags: PreferredTag[],
  overrides: Partial<BundleInput> = {},
): BundleInput {
  return {
    bundleId,
    name: `Meal ${bundleId}`,
    completeMeal: true,
    mealType: "VEGETARIAN",
    tags,
    menuFact: makeFact(`menu-${bundleId}`, "MENU", { completeMeal: true }),
    chargeFact: makeFact(`charge-${bundleId}`, "CHARGE", {
      mealPaise,
      taxPaise: 0,
      mandatoryFeePaise: 0,
      bookingPaise: 0,
    }),
    dietFact: makeFact(`diet-${bundleId}`, "DIET", {
      verifiedRestrictions: ["VEGETARIAN_ONLY", "NO_EGG"],
      hasCrossContactWarning: false,
    }),
    ...overrides,
  };
}

function makeCandidate(
  venueId: string,
  slotId: string,
  slotStart: string,
  mealPaise: number,
  tags: PreferredTag[] = ["SOUTH_INDIAN"],
  overrides: Partial<CandidateInput> = {},
): CandidateInput {
  return {
    venueId,
    venueName: `Venue ${venueId}`,
    slotId,
    slotStart,
    durationMin: 60,
    bufferMin: 15,
    slotFact: makeFact(`slot-${venueId}-${slotId}`, "SLOT", { available: true }),
    capacityFact: makeFact(`cap-${venueId}-${slotId}`, "CAPACITY", { maxCapacity: 12 }),
    routeFact: makeFact(`route-${venueId}-${slotId}`, "ROUTE", {
      outboundUpperMin: 30,
      returnUpperMin: 30,
      travelPaise: 4000,
    }),
    bundles: [makeBundle(`${venueId}-${slotId}-b1`, mealPaise, tags)],
    ...overrides,
  };
}

describe("Preference scoring and lexicographic candidate ranking", () => {
  it("scores preferredTags 100/80/60/40/20, defaults to 50 when empty, and 0 on no match", () => {
    expect(scorePreferenceTags([], ["SOUTH_INDIAN"])).toBe(50);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "NORTH_INDIAN", "CHINESE", "CONTINENTAL", "SNACKS"], ["SOUTH_INDIAN"])).toBe(100);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "NORTH_INDIAN", "CHINESE", "CONTINENTAL", "SNACKS"], ["NORTH_INDIAN"])).toBe(80);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "NORTH_INDIAN", "CHINESE", "CONTINENTAL", "SNACKS"], ["CHINESE"])).toBe(60);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "NORTH_INDIAN", "CHINESE", "CONTINENTAL", "SNACKS"], ["CONTINENTAL"])).toBe(40);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "NORTH_INDIAN", "CHINESE", "CONTINENTAL", "SNACKS"], ["SNACKS"])).toBe(20);
    expect(scorePreferenceTags(["SOUTH_INDIAN"], ["CHINESE"])).toBe(0);
    expect(scorePreferenceTags(["SOUTH_INDIAN", "CHINESE"], ["CHINESE", "SOUTH_INDIAN"])).toBe(100);
  });

  it("ranks by minimal change first, then least misery (-minScore, -sumScore), then expiry & ASCII IDs, capped at 3", () => {
    const members = [
      makeMember("m1", 30000, ["SOUTH_INDIAN", "NORTH_INDIAN"]),
      makeMember("m2", 30000, ["CHINESE", "NORTH_INDIAN"]),
    ];
    const original: OriginalIntent = {
      venueId: "v-orig",
      slotStart: "2026-12-19T07:00:00Z",
    };

    const candOrigMovedTime = makeCandidate("v-orig", "s2", "2026-12-19T07:30:00Z", 15000, ["CHINESE"]);
    const candOtherExactTimeLeastMisery = makeCandidate("v-b", "s1", "2026-12-19T07:00:00Z", 15000, ["NORTH_INDIAN"]);
    const candOtherExactTimeHigherMisery = makeCandidate("v-a", "s1", "2026-12-19T07:00:00Z", 15000, ["SOUTH_INDIAN"]);
    const candOtherLaterTime = makeCandidate("v-c", "s1", "2026-12-19T07:15:00Z", 15000, ["NORTH_INDIAN"]);

    const snapshot: SolverSnapshot = {
      nowIso: CLOCK_ISO,
      eventExpiryIso: EVENT_EXPIRY_ISO,
      intendedDate: INTENDED_DATE,
      members,
      candidates: [
        candOtherLaterTime,
        candOtherExactTimeHigherMisery,
        candOtherExactTimeLeastMisery,
        candOrigMovedTime,
      ],
    };

    const result = rankFeasibleCandidates(snapshot, original);
    expect(result.status).toBe("FEASIBLE");
    expect(result.candidates).toHaveLength(3);
    // Same venue (venueChanged=0) beats different venue (venueChanged=1)
    expect(result.candidates[0]?.venueId).toBe("v-orig");
    // Among different venues with delta=0, v-b (minScore=80) beats v-a (minScore=0)
    expect(result.candidates[1]?.venueId).toBe("v-b");
    expect(result.candidates[2]?.venueId).toBe("v-a");
    // Redacted DTO must not leak private budget or member count fields
    const dto = result.candidates[0] as unknown as Record<string, unknown>;
    expect(dto.budgetPaise).toBeUndefined();
    expect(dto.memberCount).toBeUndefined();
    expect(dto.reasons).toBeUndefined();
  });

  it("fast-check: never returns over-budget PASS, respects missing mandatory facts, caps at 3, and is permutation invariant", () => {
    const tagArb = fc.constantFrom<PreferredTag>(
      "SOUTH_INDIAN",
      "NORTH_INDIAN",
      "CHINESE",
      "CONTINENTAL",
      "SNACKS",
      "BEVERAGES",
      "OTHER",
    );

    const scenarioArb = fc.record({
      memberBudgets: fc.array(fc.integer({ min: 5000, max: 60000 }), { minLength: 2, maxLength: 6 }),
      memberTags: fc.array(fc.array(tagArb, { maxLength: 3 }), { minLength: 6, maxLength: 6 }),
      candidatePrices: fc.array(fc.integer({ min: 5000, max: 40000 }), { minLength: 1, maxLength: 5 }),
      dropCapacityIndex: fc.integer({ min: -1, max: 4 }),
    });

    fc.assert(
      fc.property(scenarioArb, ({ memberBudgets, memberTags, candidatePrices, dropCapacityIndex }) => {
        const members = memberBudgets.map((budget, i) =>
          makeMember(`m${i}`, budget, memberTags[i] ?? []),
        );
        const candidates = candidatePrices.map((price, i) =>
          makeCandidate(
            `v${i}`,
            `s${i}`,
            "2026-12-19T07:00:00Z",
            price,
            ["SOUTH_INDIAN"],
            i === dropCapacityIndex ? { capacityFact: null } : {},
          ),
        );

        const snapshot: SolverSnapshot = {
          nowIso: CLOCK_ISO,
          eventExpiryIso: EVENT_EXPIRY_ISO,
          intendedDate: INTENDED_DATE,
          members,
          candidates,
        };

        const forward = rankFeasibilityWithCheck(snapshot);
        const reversedMembers = rankFeasibilityWithCheck({
          ...snapshot,
          members: [...members].reverse(),
        });
        const reversedCandidates = rankFeasibilityWithCheck({
          ...snapshot,
          candidates: [...candidates].reverse(),
        });

        expect(forward.candidates.length).toBeLessThanOrEqual(3);
        expect(reversedMembers.candidates.map((c) => `${c.venueId}:${c.slotId}`)).toEqual(
          forward.candidates.map((c) => `${c.venueId}:${c.slotId}`),
        );
        expect(reversedCandidates.candidates.map((c) => `${c.venueId}:${c.slotId}`)).toEqual(
          forward.candidates.map((c) => `${c.venueId}:${c.slotId}`),
        );

        // No returned candidate may exceed any member's budget or have missing capacity
        for (const cand of forward.candidates) {
          const origIdx = Number(cand.venueId.slice(1));
          expect(origIdx).not.toBe(dropCapacityIndex);
          const total = candidatePrices[origIdx]! + 4000;
          for (const b of memberBudgets) {
            expect(total).toBeLessThanOrEqual(b);
          }
        }
      }),
      { numRuns: 50 },
    );
  });
});

function rankFeasibilityWithCheck(snapshot: SolverSnapshot) {
  return rankFeasibleCandidates(snapshot);
}
