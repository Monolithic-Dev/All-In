/**
 * @file Shared types, OpenAPI PrivateInput/SaveInput DTOs, and AAD helpers for occasions.
 * Usage: Imported by privateInput, planning, and API route schemas to share strict
 * private-input shapes, solver adapter mapping, and per-member AES-GCM AAD strings.
 */
import type { MemberConstraintInput } from "@/domains/planning/solver";

export type MealType =
  | "VEGETARIAN"
  | "VEGAN"
  | "EGG"
  | "NON_VEGETARIAN"
  | "ANY_COMPLETE";

export type RestrictionType =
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

export interface PrivateInputDto {
  budgetPaise: number;
  acceptedMealTypes: MealType[];
  restrictions: RestrictionType[];
  preferredTags: PreferredTag[];
  windowStart: string;
  windowEnd: string;
  returnBy: string | null;
  outboundUpperMin: number;
  returnUpperMin: number;
  transportUpperPaise: number;
  permitted: boolean;
  confirmed: true;
}

export interface SaveInputDto extends PrivateInputDto {
  expectedRev: number;
}

export interface PrivateConstraintPayload {
  budgetMaxPaise: number;
  dietaryTags: string[];
  timeWindowStartIso: string;
  timeWindowEndIso: string;
  adultConsentConfirmed: boolean;
}

export type AadDomainType = "private_input" | "assignment";

/**
 * Builds the canonical AES-256-GCM Additional Authenticated Data string for an encrypted row.
 * Binds encrypted payloads to occasionId, memberId, domainType, and monotonic version (T12).
 */
export function buildAad(
  occasionId: string,
  memberId: string,
  domainType: AadDomainType = "private_input",
  version = 1,
): string {
  return `${occasionId}:${memberId}:${domainType}:${version}`;
}

/**
 * Maps a decrypted PrivateInputDto (or legacy PrivateConstraintPayload) into solver input.
 * Keeps deterministic planning compatible with OpenAPI SaveInput fields without exposing PII.
 */
export function toSolverConstraintInput(
  memberId: string,
  stored: PrivateInputDto | PrivateConstraintPayload,
): MemberConstraintInput {
  if ("budgetMaxPaise" in stored) {
    return {
      memberId,
      budgetMaxPaise: stored.budgetMaxPaise,
      dietaryTags: stored.dietaryTags,
      timeWindowStartIso: stored.timeWindowStartIso,
      timeWindowEndIso: stored.timeWindowEndIso,
      adultConsentConfirmed: stored.adultConsentConfirmed,
    };
  }

  const dietaryTags: string[] = [];
  if (
    stored.restrictions.includes("VEGETARIAN_ONLY") ||
    stored.acceptedMealTypes.includes("VEGETARIAN")
  ) {
    dietaryTags.push("veg");
  }
  if (
    stored.restrictions.includes("VEGAN_ONLY") ||
    stored.acceptedMealTypes.includes("VEGAN")
  ) {
    dietaryTags.push("vegan");
  }

  return {
    memberId,
    budgetMaxPaise: stored.budgetPaise,
    dietaryTags,
    timeWindowStartIso: stored.windowStart,
    timeWindowEndIso: stored.windowEnd,
    adultConsentConfirmed: stored.confirmed,
  };
}
