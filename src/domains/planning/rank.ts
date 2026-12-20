/**
 * @file Pure preference scoring and lexicographic minimal-change/least-misery ranking.
 * Usage: Import `scorePreferenceTags` and `rankFeasibleCandidates` after the 3-valued
 * feasibility kernel to select at most 3 redacted candidate options.
 */
import { toUtcEpochMinutes } from "@/shared/time";
import { evaluateFeasibility } from "./feasibility";
import type {
  BundleInput,
  CandidateEvaluation,
  PreferredTag,
  SolverSnapshot,
} from "./types";

const RANK_SCORES = [100, 80, 60, 40, 20] as const;
const DEFAULT_PREFERENCE_SCORE = 50;
const MAX_RETURNED_CANDIDATES = 3;

export interface OriginalIntent {
  venueId?: string | null;
  slotStart?: string | null;
}

export interface RedactedRankedCandidate {
  venueId: string;
  slotId: string;
  venueLabel: string;
  startAt: string;
  validUntil: string;
  sourceMode: "FIXTURE";
  changeLabel: string;
}

export interface RankedSolveResult {
  status: "FEASIBLE" | "NEEDS_EVIDENCE" | "UNRESOLVED";
  candidates: RedactedRankedCandidate[];
}

/**
 * Computes a member's preference score for a bundle's tags.
 * Empty preferences return neutral 50; ranked tags 1..5 score 100, 80, 60, 40, 20;
 * unmatched tags score 0, and the highest matching rank wins.
 */
export function scorePreferenceTags(
  preferredTags: readonly PreferredTag[],
  bundleTags: readonly PreferredTag[],
): number {
  if (preferredTags.length === 0) return DEFAULT_PREFERENCE_SCORE;

  let best = 0;
  for (let idx = 0; idx < preferredTags.length && idx < RANK_SCORES.length; idx++) {
    const tag = preferredTags[idx]!;
    if (bundleTags.includes(tag)) {
      best = Math.max(best, RANK_SCORES[idx]!);
    }
  }
  return best;
}

/**
 * Computes the earliest expiry epoch minute across all facts supporting a candidate.
 * Used as a deterministic tie-breaker preferring longer-lived evidence.
 */
function minFactExpiryEpochMin(evaluation: CandidateEvaluation): number {
  const c = evaluation.candidate;
  const facts = [
    c.slotFact,
    c.capacityFact,
    c.routeFact,
    ...c.bundles.flatMap((b) => [b.menuFact, b.chargeFact, b.dietFact]),
  ];
  let earliest = Number.POSITIVE_INFINITY;
  for (const fact of facts) {
    if (!fact) continue;
    try {
      earliest = Math.min(earliest, toUtcEpochMinutes(fact.expiresAt));
    } catch {
      // Unparseable expiry cannot win freshness tie-break.
      return 0;
    }
  }
  return Number.isFinite(earliest) ? earliest : 0;
}

/**
 * Compares two strings strictly by ASCII code unit order for locale-independent sorting.
 */
function asciiCompare(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Builds a concise, privacy-safe label describing how a candidate relates to original intent.
 * Never exposes member counts, budgets, or individual rejection reasons.
 */
function formatChangeLabel(venueChanged: number, startDeltaAbsMin: number): string {
  if (venueChanged === 0 && startDeltaAbsMin === 0) {
    return "Same venue and time";
  }
  if (venueChanged === 0) {
    return `Same venue, ${startDeltaAbsMin}m time shift`;
  }
  if (startDeltaAbsMin === 0) {
    return "Different venue, same time";
  }
  return `Different venue, ${startDeltaAbsMin}m time shift`;
}

/**
 * Evaluates feasibility and ranks passing candidates by minimal change then least misery:
 * (venueChanged, startDeltaAbsMin, -minScore, -sumScore, -expiryEpochMin, venueId, slotId).
 * Returns at most 3 redacted candidate DTOs with no private budget or roster count leaks.
 */
export function rankFeasibleCandidates(
  snapshot: SolverSnapshot,
  original?: OriginalIntent,
): RankedSolveResult {
  const feasibility = evaluateFeasibility(snapshot);
  if (feasibility.status !== "FEASIBLE") {
    return { status: feasibility.status, candidates: [] };
  }

  const membersById = new Map(snapshot.members.map((m) => [m.memberId, m]));
  const originalSlotMin =
    original?.slotStart != null ? toUtcEpochMinutes(original.slotStart) : null;

  const scored = feasibility.passingCandidates.map((evaluation) => {
    const c = evaluation.candidate;
    const bundlesById = new Map<string, BundleInput>(
      c.bundles.map((b) => [b.bundleId, b]),
    );

    let minScore = Number.POSITIVE_INFINITY;
    let sumScore = 0;

    for (const memberEval of evaluation.memberResults) {
      const member = membersById.get(memberEval.memberId);
      const preferredTags = member?.preferredTags ?? [];

      const passing = memberEval.bundleResults
        .filter((b) => b.status === "PASS" && b.totalCostPaise !== null)
        .map((b) => {
          const bundle = bundlesById.get(b.bundleId);
          return {
            bundleId: b.bundleId,
            score: scorePreferenceTags(preferredTags, bundle?.tags ?? []),
            totalCostPaise: b.totalCostPaise ?? 0,
          };
        })
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (a.totalCostPaise !== b.totalCostPaise) return a.totalCostPaise - b.totalCostPaise;
          return asciiCompare(a.bundleId, b.bundleId);
        });

      const bestScore = passing[0]?.score ?? 0;
      minScore = Math.min(minScore, bestScore);
      sumScore += bestScore;
    }

    if (!Number.isFinite(minScore)) minScore = 0;

    const venueChanged =
      original?.venueId != null ? (c.venueId !== original.venueId ? 1 : 0) : 0;
    const startDeltaAbsMin =
      originalSlotMin !== null
        ? Math.abs(toUtcEpochMinutes(c.slotStart) - originalSlotMin)
        : 0;
    const expiryEpochMin = minFactExpiryEpochMin(evaluation);

    return {
      evaluation,
      venueChanged,
      startDeltaAbsMin,
      minScore,
      sumScore,
      expiryEpochMin,
    };
  });

  scored.sort((a, b) => {
    if (a.venueChanged !== b.venueChanged) return a.venueChanged - b.venueChanged;
    if (a.startDeltaAbsMin !== b.startDeltaAbsMin) {
      return a.startDeltaAbsMin - b.startDeltaAbsMin;
    }
    if (b.minScore !== a.minScore) return b.minScore - a.minScore;
    if (b.sumScore !== a.sumScore) return b.sumScore - a.sumScore;
    if (b.expiryEpochMin !== a.expiryEpochMin) return b.expiryEpochMin - a.expiryEpochMin;
    const venueCmp = asciiCompare(a.evaluation.candidate.venueId, b.evaluation.candidate.venueId);
    if (venueCmp !== 0) return venueCmp;
    return asciiCompare(a.evaluation.candidate.slotId, b.evaluation.candidate.slotId);
  });

  const candidates: RedactedRankedCandidate[] = scored
    .slice(0, MAX_RETURNED_CANDIDATES)
    .map((entry) => ({
      venueId: entry.evaluation.candidate.venueId,
      slotId: entry.evaluation.candidate.slotId,
      venueLabel: entry.evaluation.candidate.venueName,
      startAt: entry.evaluation.candidate.slotStart,
      validUntil: new Date(entry.expiryEpochMin * 60_000).toISOString(),
      sourceMode: "FIXTURE",
      changeLabel: formatChangeLabel(entry.venueChanged, entry.startDeltaAbsMin),
    }));

  return {
    status: "FEASIBLE",
    candidates,
  };
}
