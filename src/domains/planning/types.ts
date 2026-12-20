/**
 * @file Strict pure domain types and hard bounds for the 3-valued feasibility kernel.
 * Usage: Import in `src/domains/planning/feasibility.ts`, ranking modules, and unit tests.
 */

export const MAX_MEMBERS = 12;
export const MAX_CANDIDATES = 210;
export const MAX_BUNDLES_PER_CANDIDATE = 20;
export const MAX_BUDGET_PAISE = 1_000_000;

export type TruthState = "PASS" | "FAIL" | "UNKNOWN";

export type FactKind = "MENU" | "CHARGE" | "ROUTE" | "SLOT" | "CAPACITY" | "DIET";

export type MealType =
  | "VEGETARIAN"
  | "VEGAN"
  | "EGG"
  | "NON_VEGETARIAN"
  | "ANY_COMPLETE";

export type DietRestriction =
  | "VEGETARIAN_ONLY"
  | "VEGAN_ONLY"
  | "NO_EGG"
  | "NO_NUTS"
  | "OTHER_UNVERIFIED";

export type PreferredTag =
  | "SOUTH_INDIAN"
  | "NORTH_INDIAN"
  | "CHINESE"
  | "CONTINENTAL"
  | "SNACKS"
  | "BEVERAGES"
  | "OTHER";

export interface FactRecord {
  factId: string;
  kind: FactKind;
  source: "FIXTURE" | "MANUAL";
  observedAt: string;
  expiresAt: string;
  applicableDate: string;
  contestFlag: boolean;
  payload: Record<string, unknown>;
}

export interface MemberKernelInput {
  memberId: string;
  version: number;
  confirmed: boolean;
  permitted: boolean | null;
  budgetPaise: number | null;
  acceptedMealTypes: MealType[];
  restrictions: DietRestriction[];
  preferredTags: PreferredTag[];
  windowStart: string;
  windowEnd: string;
  returnBy: string | null;
  outboundUpperMin: number | null;
  returnUpperMin: number | null;
  transportUpperPaise: number | null;
}

export interface BundleInput {
  bundleId: string;
  name: string;
  completeMeal: boolean;
  mealType: Exclude<MealType, "ANY_COMPLETE">;
  tags: PreferredTag[];
  menuFact: FactRecord | null;
  chargeFact: FactRecord | null;
  dietFact: FactRecord | null;
}

export interface CandidateInput {
  venueId: string;
  venueName: string;
  slotId: string;
  slotStart: string;
  durationMin: number | null;
  bufferMin: number | null;
  slotFact: FactRecord | null;
  capacityFact: FactRecord | null;
  routeFact: FactRecord | null;
  bundles: BundleInput[];
}

export interface SolverSnapshot {
  nowIso: string;
  eventExpiryIso: string;
  intendedDate: string;
  members: MemberKernelInput[];
  candidates: CandidateInput[];
}

export interface BundleEvaluation {
  bundleId: string;
  status: TruthState;
  totalCostPaise: number | null;
  reasons: string[];
}

export interface MemberCandidateEvaluation {
  memberId: string;
  status: TruthState;
  bestBundle: BundleEvaluation | null;
  bundleResults: BundleEvaluation[];
}

export interface CandidateEvaluation {
  candidate: CandidateInput;
  status: TruthState;
  sharedStatus: TruthState;
  memberResults: MemberCandidateEvaluation[];
  evidenceRefs: string[];
}

export interface FeasibilityOutcome {
  status: "FEASIBLE" | "NEEDS_EVIDENCE" | "UNRESOLVED";
  passingCandidates: CandidateEvaluation[];
  unknownCandidates: CandidateEvaluation[];
  failedCandidates: CandidateEvaluation[];
}
