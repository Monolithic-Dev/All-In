/**
 * @file Shared types and AAD helpers for the occasions domain.
 * Usage: Imported by privateInput and planning modules to share PrivateConstraintPayload
 * and per-occasion/member AES-GCM AAD formatting without circular dependencies.
 */

export interface PrivateConstraintPayload {
  budgetMaxPaise: number;
  dietaryTags: string[];
  timeWindowStartIso: string;
  timeWindowEndIso: string;
  adultConsentConfirmed: boolean;
}

/**
 * Builds the canonical AES-256-GCM Additional Authenticated Data string for a member record.
 * Binds encrypted constraints and assignments to their owning occasionId and memberId.
 */
export function buildAad(occasionId: string, memberId: string): string {
  return `${occasionId}:${memberId}`;
}
