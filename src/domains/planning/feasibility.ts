/**
 * @file Pure 3-valued feasibility kernel (PASS / FAIL / UNKNOWN) for group planning.
 * Usage: Import `conjunction`, `evaluateCandidate`, and `evaluateFeasibility` from pure
 * callers and ranking layers. Performs zero database, network, or ambient clock reads.
 */
import { isSameIstDate, parseOffsetInstant, toUtcEpochMinutes } from "@/shared/time";
import {
  MAX_BUDGET_PAISE,
  MAX_BUNDLES_PER_CANDIDATE,
  MAX_CANDIDATES,
  MAX_MEMBERS,
  type BundleEvaluation,
  type BundleInput,
  type CandidateEvaluation,
  type CandidateInput,
  type FactRecord,
  type FeasibilityOutcome,
  type MemberCandidateEvaluation,
  type MemberKernelInput,
  type SolverSnapshot,
  type TruthState,
} from "./types";

/**
 * Combines 3-valued check outcomes using Kleene-style strong conjunction.
 * Any FAIL dominates UNKNOWN, and UNKNOWN dominates PASS.
 */
export function conjunction(states: readonly TruthState[]): TruthState {
  if (states.includes("FAIL")) return "FAIL";
  if (states.includes("UNKNOWN")) return "UNKNOWN";
  return "PASS";
}

/**
 * Maps a nullable boolean into 3-valued logic without fail-open defaults.
 * Missing (null/undefined) values always resolve to UNKNOWN.
 */
function knownBool(value: boolean | null | undefined): TruthState {
  if (value === true) return "PASS";
  if (value === false) return "FAIL";
  return "UNKNOWN";
}

/**
 * Validates that a fact exists, is uncontested, matches the intended date,
 * and is strictly unexpired (`now < expiresAt`).
 */
function checkFactFreshness(
  fact: FactRecord | null,
  nowMin: number,
  intendedDate: string,
): TruthState {
  if (!fact) return "UNKNOWN";
  if (fact.source !== "FIXTURE" && fact.source !== "MANUAL") return "UNKNOWN";
  if (fact.contestFlag) return "UNKNOWN";
  if (fact.applicableDate !== intendedDate) return "UNKNOWN";

  let observedMin: number;
  let expiresMin: number;
  try {
    observedMin = toUtcEpochMinutes(fact.observedAt);
    expiresMin = toUtcEpochMinutes(fact.expiresAt);
  } catch {
    return "UNKNOWN";
  }

  if (observedMin > nowMin || nowMin >= expiresMin) {
    return "UNKNOWN";
  }
  return "PASS";
}

/**
 * Reads a nullable non-negative integer field from a fact payload.
 * Returns "INVALID" for negative/non-integer/non-finite values and "MISSING" for null/undefined.
 */
function readNonNegativeInt(
  payload: Record<string, unknown>,
  key: string,
): number | "MISSING" | "INVALID" {
  const raw = payload[key];
  if (raw === null || raw === undefined) return "MISSING";
  if (typeof raw !== "number" || !Number.isSafeInteger(raw) || raw < 0) {
    return "INVALID";
  }
  return raw;
}

/**
 * Validates hard snapshot size bounds (max 12 members, 210 candidates, 20 bundles each)
 * and throws immediately if an oversized payload reaches the pure kernel.
 */
function assertSnapshotBounds(snapshot: SolverSnapshot): void {
  if (snapshot.members.length > MAX_MEMBERS) {
    throw new Error(`Snapshot exceeds maximum members (${MAX_MEMBERS}).`);
  }
  if (snapshot.candidates.length > MAX_CANDIDATES) {
    throw new Error(`Snapshot exceeds maximum candidates (${MAX_CANDIDATES}).`);
  }
  for (const candidate of snapshot.candidates) {
    if (candidate.bundles.length > MAX_BUNDLES_PER_CANDIDATE) {
      throw new Error(
        `Candidate ${candidate.venueId}/${candidate.slotId} exceeds maximum bundles (${MAX_BUNDLES_PER_CANDIDATE}).`,
      );
    }
  }
}

/**
 * Evaluates candidate-level shared facts: event expiry, SLOT availability,
 * CAPACITY >= roster size, and ROUTE fact freshness.
 */
function evaluateSharedFacts(
  candidate: CandidateInput,
  memberCount: number,
  nowMin: number,
  eventExpiryMin: number,
  intendedDate: string,
): { status: TruthState; travelPaise: number | "MISSING" | "INVALID"; candOutboundMin: number | "MISSING" | "INVALID"; candReturnMin: number | "MISSING" | "INVALID" } {
  const states: TruthState[] = [];

  if (nowMin >= eventExpiryMin) {
    states.push("UNKNOWN");
  }

  const slotFresh = checkFactFreshness(candidate.slotFact, nowMin, intendedDate);
  if (slotFresh !== "PASS") {
    states.push("UNKNOWN");
  } else {
    const avail = candidate.slotFact!.payload.available;
    states.push(knownBool(typeof avail === "boolean" ? avail : null));
  }

  const capFresh = checkFactFreshness(candidate.capacityFact, nowMin, intendedDate);
  if (capFresh !== "PASS") {
    states.push("UNKNOWN");
  } else {
    const cap = readNonNegativeInt(candidate.capacityFact!.payload, "maxCapacity");
    if (cap === "INVALID") states.push("FAIL");
    else if (cap === "MISSING") states.push("UNKNOWN");
    else states.push(cap >= memberCount ? "PASS" : "FAIL");
  }

  const routeFresh = checkFactFreshness(candidate.routeFact, nowMin, intendedDate);
  let travelPaise: number | "MISSING" | "INVALID" = "MISSING";
  let candOutboundMin: number | "MISSING" | "INVALID" = "MISSING";
  let candReturnMin: number | "MISSING" | "INVALID" = "MISSING";

  if (routeFresh !== "PASS") {
    states.push("UNKNOWN");
  } else {
    travelPaise = readNonNegativeInt(candidate.routeFact!.payload, "travelPaise");
    candOutboundMin = readNonNegativeInt(candidate.routeFact!.payload, "outboundUpperMin");
    candReturnMin = readNonNegativeInt(candidate.routeFact!.payload, "returnUpperMin");
    if (travelPaise === "INVALID" || candOutboundMin === "INVALID" || candReturnMin === "INVALID") {
      states.push("FAIL");
    } else if (
      travelPaise === "MISSING" ||
      candOutboundMin === "MISSING" ||
      candReturnMin === "MISSING"
    ) {
      states.push("UNKNOWN");
    }
  }

  return {
    status: conjunction(states),
    travelPaise,
    candOutboundMin,
    candReturnMin,
  };
}

/**
 * Checks permission and hard UTC-minute time bounds (departure, return, returnBy,
 * and same IST calendar date without midnight crossing) for one member at one candidate.
 */
function evaluateMemberTimeAndPermission(
  member: MemberKernelInput,
  candidate: CandidateInput,
  candOutboundMin: number | "MISSING" | "INVALID",
  candReturnMin: number | "MISSING" | "INVALID",
): TruthState {
  const states: TruthState[] = [knownBool(member.permitted)];
  if (!member.confirmed) {
    states.push("FAIL");
  }

  if (
    candidate.durationMin === null ||
    candidate.bufferMin === null ||
    member.outboundUpperMin === null ||
    member.returnUpperMin === null ||
    candOutboundMin === "MISSING" ||
    candReturnMin === "MISSING"
  ) {
    states.push("UNKNOWN");
    return conjunction(states);
  }

  if (
    !Number.isSafeInteger(candidate.durationMin) ||
    candidate.durationMin < 0 ||
    !Number.isSafeInteger(candidate.bufferMin) ||
    candidate.bufferMin < 0 ||
    !Number.isSafeInteger(member.outboundUpperMin) ||
    member.outboundUpperMin < 0 ||
    !Number.isSafeInteger(member.returnUpperMin) ||
    member.returnUpperMin < 0 ||
    candOutboundMin === "INVALID" ||
    candReturnMin === "INVALID"
  ) {
    states.push("FAIL");
    return conjunction(states);
  }

  let slotStartDate: Date;
  let winStartMin: number;
  let winEndMin: number;
  let returnByMin: number | null = null;
  try {
    slotStartDate = parseOffsetInstant(candidate.slotStart);
    winStartMin = toUtcEpochMinutes(member.windowStart);
    winEndMin = toUtcEpochMinutes(member.windowEnd);
    if (member.returnBy !== null) {
      returnByMin = toUtcEpochMinutes(member.returnBy);
    }
  } catch {
    states.push("FAIL");
    return conjunction(states);
  }

  const slotStartMin = Math.floor(slotStartDate.getTime() / 60_000);
  const outboundMin = Math.max(candOutboundMin, member.outboundUpperMin);
  const returnMin = Math.max(candReturnMin, member.returnUpperMin);
  const departMin = slotStartMin - outboundMin;
  const returnUpperMin = slotStartMin + candidate.durationMin + returnMin + candidate.bufferMin;
  const deadlineMin = returnByMin !== null ? Math.min(winEndMin, returnByMin) : winEndMin;

  const departDate = new Date(departMin * 60_000);
  const returnDate = new Date(returnUpperMin * 60_000);
  if (!isSameIstDate(departDate, returnDate)) {
    states.push("FAIL");
    return conjunction(states);
  }

  states.push(departMin >= winStartMin && returnUpperMin <= deadlineMin ? "PASS" : "FAIL");
  return conjunction(states);
}

/**
 * Evaluates a single bundle for a single member covering meal adequacy, diet proof,
 * paid-booking exclusion, and integer-paise upper-cost bound.
 */
function evaluateBundleForMember(
  bundle: BundleInput,
  member: MemberKernelInput,
  travelPaise: number | "MISSING" | "INVALID",
  nowMin: number,
  intendedDate: string,
): BundleEvaluation {
  const states: TruthState[] = [];
  const reasons: string[] = [];

  if (!bundle.completeMeal) {
    states.push("FAIL");
    reasons.push("INCOMPLETE_MEAL");
  }

  const acceptedMeal =
    member.acceptedMealTypes.includes("ANY_COMPLETE") ||
    member.acceptedMealTypes.includes(bundle.mealType);
  if (!acceptedMeal) {
    states.push("FAIL");
    reasons.push("MEAL_TYPE_MISMATCH");
  }

  const menuFresh = checkFactFreshness(bundle.menuFact, nowMin, intendedDate);
  if (menuFresh !== "PASS") {
    states.push("UNKNOWN");
    reasons.push("MENU_FACT_UNKNOWN");
  } else if (bundle.menuFact!.payload.completeMeal !== true) {
    states.push("FAIL");
    reasons.push("MENU_NOT_COMPLETE");
  }

  const dietFresh = checkFactFreshness(bundle.dietFact, nowMin, intendedDate);
  if (member.restrictions.includes("OTHER_UNVERIFIED")) {
    states.push("UNKNOWN");
    reasons.push("UNVERIFIED_RESTRICTION");
  } else if (member.restrictions.length > 0) {
    if (dietFresh !== "PASS") {
      states.push("UNKNOWN");
      reasons.push("DIET_FACT_UNKNOWN");
    } else {
      const payload = bundle.dietFact!.payload;
      if (payload.hasCrossContactWarning === true) {
        states.push("UNKNOWN");
        reasons.push("CROSS_CONTACT_WARNING");
      } else {
        const verified = Array.isArray(payload.verifiedRestrictions)
          ? payload.verifiedRestrictions.map(String)
          : [];
        const allVerified = member.restrictions.every((r) => verified.includes(r));
        if (!allVerified) {
          states.push("UNKNOWN");
          reasons.push("DIET_PROOF_MISSING");
        }
      }
    }
  }

  let totalCostPaise: number | null = null;
  const chargeFresh = checkFactFreshness(bundle.chargeFact, nowMin, intendedDate);
  if (chargeFresh !== "PASS") {
    states.push("UNKNOWN");
    reasons.push("CHARGE_FACT_UNKNOWN");
  } else {
    const meal = readNonNegativeInt(bundle.chargeFact!.payload, "mealPaise");
    const tax = readNonNegativeInt(bundle.chargeFact!.payload, "taxPaise");
    const fee = readNonNegativeInt(bundle.chargeFact!.payload, "mandatoryFeePaise");
    const booking = readNonNegativeInt(bundle.chargeFact!.payload, "bookingPaise");
    const memberTransport = member.transportUpperPaise;

    if (
      meal === "INVALID" ||
      tax === "INVALID" ||
      fee === "INVALID" ||
      booking === "INVALID" ||
      travelPaise === "INVALID" ||
      (memberTransport !== null &&
        (!Number.isSafeInteger(memberTransport) || memberTransport < 0))
    ) {
      states.push("FAIL");
      reasons.push("INVALID_MONEY");
    } else if (
      meal === "MISSING" ||
      tax === "MISSING" ||
      fee === "MISSING" ||
      booking === "MISSING" ||
      travelPaise === "MISSING" ||
      memberTransport === null ||
      member.budgetPaise === null
    ) {
      states.push("UNKNOWN");
      reasons.push("MISSING_COST_COMPONENT");
    } else if (booking !== 0) {
      states.push("UNKNOWN");
      reasons.push("PAID_BOOKING_EXCLUDED");
    } else if (
      !Number.isSafeInteger(member.budgetPaise) ||
      member.budgetPaise < 0 ||
      member.budgetPaise > MAX_BUDGET_PAISE
    ) {
      states.push("FAIL");
      reasons.push("INVALID_BUDGET");
    } else {
      const effectiveTravel = Math.max(travelPaise, memberTransport);
      totalCostPaise = meal + tax + fee + effectiveTravel + booking;
      if (!Number.isSafeInteger(totalCostPaise)) {
        states.push("FAIL");
        reasons.push("MONEY_OVERFLOW");
      } else {
        states.push(totalCostPaise <= member.budgetPaise ? "PASS" : "FAIL");
        if (totalCostPaise > member.budgetPaise) {
          reasons.push("OVER_BUDGET");
        }
      }
    }
  }

  return {
    bundleId: bundle.bundleId,
    status: conjunction(states),
    totalCostPaise,
    reasons,
  };
}

/**
 * Evaluates a single venue/slot candidate against all members in a snapshot.
 * Returns per-member 3-valued status and deduplicated supporting fact IDs.
 */
export function evaluateCandidate(
  snapshot: SolverSnapshot,
  candidate: CandidateInput,
): CandidateEvaluation {
  assertSnapshotBounds(snapshot);

  const nowMin = toUtcEpochMinutes(snapshot.nowIso);
  const eventExpiryMin = toUtcEpochMinutes(snapshot.eventExpiryIso);
  const sortedMembers = [...snapshot.members].sort((a, b) =>
    a.memberId.localeCompare(b.memberId),
  );

  const shared = evaluateSharedFacts(
    candidate,
    sortedMembers.length,
    nowMin,
    eventExpiryMin,
    snapshot.intendedDate,
  );

  const evidenceIds = new Set<string>();
  for (const f of [candidate.slotFact, candidate.capacityFact, candidate.routeFact]) {
    if (f) evidenceIds.add(f.factId);
  }
  for (const b of candidate.bundles) {
    for (const f of [b.menuFact, b.chargeFact, b.dietFact]) {
      if (f) evidenceIds.add(f.factId);
    }
  }

  const memberResults: MemberCandidateEvaluation[] = sortedMembers.map((member) => {
    const timePermStatus = evaluateMemberTimeAndPermission(
      member,
      candidate,
      shared.candOutboundMin,
      shared.candReturnMin,
    );

    const bundleResults = candidate.bundles.map((bundle) =>
      evaluateBundleForMember(
        bundle,
        member,
        shared.travelPaise,
        nowMin,
        snapshot.intendedDate,
      ),
    );

    const passingBundles = bundleResults
      .filter((r) => r.status === "PASS" && r.totalCostPaise !== null)
      .sort((a, b) => {
        const diff = (a.totalCostPaise ?? 0) - (b.totalCostPaise ?? 0);
        return diff !== 0 ? diff : a.bundleId.localeCompare(b.bundleId);
      });

    let bundleAggregate: TruthState;
    if (passingBundles.length > 0) {
      bundleAggregate = "PASS";
    } else if (
      bundleResults.length > 0 &&
      bundleResults.every((r) => r.status === "FAIL")
    ) {
      bundleAggregate = "FAIL";
    } else {
      bundleAggregate = "UNKNOWN";
    }

    return {
      memberId: member.memberId,
      status: conjunction([timePermStatus, bundleAggregate]),
      bestBundle: passingBundles[0] ?? null,
      bundleResults,
    };
  });

  const overallStatus = conjunction([
    shared.status,
    ...memberResults.map((m) => m.status),
  ]);

  return {
    candidate,
    status: overallStatus,
    sharedStatus: shared.status,
    memberResults,
    evidenceRefs: Array.from(evidenceIds).sort(),
  };
}

/**
 * Evaluates all candidates in a snapshot and partitions them into PASS, UNKNOWN, and FAIL.
 * Overall outcome is NEEDS_EVIDENCE when no candidate passes but at least one is UNKNOWN.
 */
export function evaluateFeasibility(snapshot: SolverSnapshot): FeasibilityOutcome {
  assertSnapshotBounds(snapshot);

  const passingCandidates: CandidateEvaluation[] = [];
  const unknownCandidates: CandidateEvaluation[] = [];
  const failedCandidates: CandidateEvaluation[] = [];

  for (const candidate of snapshot.candidates) {
    const result = evaluateCandidate(snapshot, candidate);
    if (result.status === "PASS") passingCandidates.push(result);
    else if (result.status === "UNKNOWN") unknownCandidates.push(result);
    else failedCandidates.push(result);
  }

  const status =
    passingCandidates.length > 0
      ? "FEASIBLE"
      : unknownCandidates.length > 0
        ? "NEEDS_EVIDENCE"
        : "UNRESOLVED";

  return {
    status,
    passingCandidates,
    unknownCandidates,
    failedCandidates,
  };
}
