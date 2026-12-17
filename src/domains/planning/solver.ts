export interface MemberConstraintInput {
  memberId: string;
  budgetMaxPaise: number;
  dietaryTags: string[];
  timeWindowStartIso: string;
  timeWindowEndIso: string;
  adultConsentConfirmed: boolean;
}

export interface EvidenceFactInput {
  id: string;
  category: "MENU" | "CHARGE" | "ROUTE" | "SLOT" | "CAPACITY" | "DIET";
  evidenceRef: string;
  payload: Record<string, unknown>;
}

export interface CandidateMeal {
  venueId: string;
  venueName: string;
  mealId: string;
  mealName: string;
  basePricePaise: number;
  compulsoryFeePaise: number;
  dietaryTags: string[];
  slotStartIso: string;
  slotEndIso: string;
  maxCapacity: number;
  evidenceRefs: string[];
}

export interface MemberAssignmentResult {
  memberId: string;
  venueId: string;
  venueName: string;
  mealId: string;
  mealName: string;
  totalCostPaise: number;
  withinBudget: boolean;
  evidenceRefs: string[];
}

export interface SharedPlanSummary {
  venueId: string;
  venueName: string;
  slotStartIso: string;
  slotEndIso: string;
  participantCount: number;
  evidenceRefs: string[];
  mode: "FIXTURE";
}

export type SolveOutcome =
  | {
      status: "FEASIBLE";
      sharedPlan: SharedPlanSummary;
      assignments: MemberAssignmentResult[];
    }
  | {
      status: "NEEDS_EVIDENCE" | "UNRESOLVED";
      reason: string;
      missingCategories: string[];
    };

function parseCandidatesFromFacts(facts: EvidenceFactInput[]): {
  candidates: CandidateMeal[];
  missingCategories: string[];
} {
  const categoriesPresent = new Set(facts.map((f) => f.category));
  const required = ["MENU", "CHARGE", "SLOT", "CAPACITY"] as const;
  const missingCategories = required.filter((c) => !categoriesPresent.has(c));
  if (missingCategories.length > 0) {
    return { candidates: [], missingCategories };
  }

  const menuFacts = facts.filter((f) => f.category === "MENU");
  const chargeFact = facts.find((f) => f.category === "CHARGE");
  const slotFact = facts.find((f) => f.category === "SLOT");
  const capacityFact = facts.find((f) => f.category === "CAPACITY");

  const compulsoryFeePaise = Number(
    chargeFact?.payload.compulsoryFeePaise ?? 0,
  );
  const slotStartIso = String(slotFact?.payload.slotStartIso ?? "");
  const slotEndIso = String(slotFact?.payload.slotEndIso ?? "");
  const maxCapacity = Number(capacityFact?.payload.maxCapacity ?? 0);

  if (
    !Number.isInteger(compulsoryFeePaise) ||
    compulsoryFeePaise < 0 ||
    !slotStartIso ||
    !slotEndIso ||
    !Number.isInteger(maxCapacity) ||
    maxCapacity <= 0
  ) {
    return { candidates: [], missingCategories: ["CHARGE", "SLOT", "CAPACITY"] };
  }

  const candidates: CandidateMeal[] = [];
  for (const m of menuFacts) {
    const basePricePaise = Number(m.payload.basePricePaise ?? -1);
    if (!Number.isInteger(basePricePaise) || basePricePaise <= 0) {
      continue;
    }
    candidates.push({
      venueId: String(m.payload.venueId ?? "venue-1"),
      venueName: String(m.payload.venueName ?? "Fixture Kitchen"),
      mealId: String(m.payload.mealId ?? m.id),
      mealName: String(m.payload.mealName ?? "Standard Meal"),
      basePricePaise,
      compulsoryFeePaise,
      dietaryTags: Array.isArray(m.payload.dietaryTags)
        ? m.payload.dietaryTags.map(String)
        : [],
      slotStartIso,
      slotEndIso,
      maxCapacity,
      evidenceRefs: [
        m.evidenceRef,
        chargeFact!.evidenceRef,
        slotFact!.evidenceRef,
        capacityFact!.evidenceRef,
      ],
    });
  }

  return { candidates, missingCategories: [] };
}

export function solveOccasionPlan(
  members: MemberConstraintInput[],
  facts: EvidenceFactInput[],
): SolveOutcome {
  if (members.length < 2) {
    return {
      status: "UNRESOLVED",
      reason: "At least 2 active members with confirmed inputs are required.",
      missingCategories: [],
    };
  }

  for (const m of members) {
    if (!m.adultConsentConfirmed) {
      return {
        status: "UNRESOLVED",
        reason: "All members must confirm adult consent.",
        missingCategories: [],
      };
    }
    if (!Number.isInteger(m.budgetMaxPaise) || m.budgetMaxPaise <= 0) {
      return {
        status: "UNRESOLVED",
        reason: "Invalid budget constraint.",
        missingCategories: [],
      };
    }
  }

  const { candidates, missingCategories } = parseCandidatesFromFacts(facts);
  if (missingCategories.length > 0 || candidates.length === 0) {
    return {
      status: "NEEDS_EVIDENCE",
      reason: "Required synthetic evidence facts are missing or incomplete.",
      missingCategories,
    };
  }

  // Deterministic selection: group by venueId, check capacity & time window,
  // then assign each member their lowest-cost feasible meal.
  const firstCandidate = candidates[0]!;
  if (members.length > firstCandidate.maxCapacity) {
    return {
      status: "UNRESOLVED",
      reason: "Group size exceeds venue capacity.",
      missingCategories: [],
    };
  }

  const slotStart = Date.parse(firstCandidate.slotStartIso);
  const slotEnd = Date.parse(firstCandidate.slotEndIso);

  const assignments: MemberAssignmentResult[] = [];
  for (const member of members) {
    const winStart = Date.parse(member.timeWindowStartIso);
    const winEnd = Date.parse(member.timeWindowEndIso);
    if (
      Number.isNaN(winStart) ||
      Number.isNaN(winEnd) ||
      slotStart < winStart ||
      slotEnd > winEnd
    ) {
      return {
        status: "UNRESOLVED",
        reason: "Slot falls outside one or more member time windows.",
        missingCategories: [],
      };
    }

    const feasibleMeals = candidates
      .filter((c) => {
        const total = c.basePricePaise + c.compulsoryFeePaise;
        const budgetOk = total <= member.budgetMaxPaise;
        const dietOk = member.dietaryTags.every((tag) =>
          c.dietaryTags.includes(tag),
        );
        return budgetOk && dietOk;
      })
      .sort(
        (a, b) =>
          a.basePricePaise +
          a.compulsoryFeePaise -
          (b.basePricePaise + b.compulsoryFeePaise),
      );

    const chosen = feasibleMeals[0];
    if (!chosen) {
      return {
        status: "UNRESOLVED",
        reason: "No feasible meal satisfies all hard constraints.",
        missingCategories: [],
      };
    }

    assignments.push({
      memberId: member.memberId,
      venueId: chosen.venueId,
      venueName: chosen.venueName,
      mealId: chosen.mealId,
      mealName: chosen.mealName,
      totalCostPaise: chosen.basePricePaise + chosen.compulsoryFeePaise,
      withinBudget: true,
      evidenceRefs: chosen.evidenceRefs,
    });
  }

  const allEvidenceRefs = Array.from(
    new Set(assignments.flatMap((a) => a.evidenceRefs)),
  );

  return {
    status: "FEASIBLE",
    sharedPlan: {
      venueId: firstCandidate.venueId,
      venueName: firstCandidate.venueName,
      slotStartIso: firstCandidate.slotStartIso,
      slotEndIso: firstCandidate.slotEndIso,
      participantCount: members.length,
      evidenceRefs: allEvidenceRefs,
      mode: "FIXTURE",
    },
    assignments,
  };
}
