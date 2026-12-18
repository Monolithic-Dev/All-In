/**
 * @file Runtime source mode banner copy and fixture-mode helper predicates.
 * Usage: Import `getModeBanner` and `isFixtureMode` in `ModeBanner` UI components and
 * server mode guards so synthetic fixture data is always labeled unmistakably.
 */
import type { OccasionMode } from "./types";

export const MODE_BANNERS: Readonly<Record<OccasionMode, string>> = {
  FIXTURE: "Illustrative demo data — not live restaurant information",
  STAGING: "Authorised test discovery only",
  LIVE: "Live discovery only — not a quote/confirmed table",
};

/**
 * Returns the persistent user-facing provenance banner copy for a runtime mode.
 * Ensures every screen clearly distinguishes synthetic fixture data from
 * staging or live read-only restaurant discovery.
 */
export function getModeBanner(mode: OccasionMode): string {
  return MODE_BANNERS[mode];
}

/**
 * Checks whether the current occasion runs in offline synthetic FIXTURE mode.
 * Used by guards and UI components to prevent mixing fixture and live batches.
 */
export function isFixtureMode(mode: OccasionMode): boolean {
  return mode === "FIXTURE";
}
