/**
 * @file Sentinel privacy leak scanner for unit, integration, and Playwright E2E tests.
 * Usage: Pass canary private budget/dietary strings and captured HTTP, DOM, storage, and
 * log payloads to detect any accidental disclosure across shared boundaries.
 */

export interface PrivacyLeakFinding {
  surface: string;
  sentinel: string;
}

/**
 * Scans serialized surfaces (HTTP JSON, DOM text, storage dumps, logs) for canary sentinels.
 * Returns every `(surface, sentinel)` pair where a private sentinel leaked outside its boundary.
 */
export function scanForPrivacyLeaks(
  sentinels: string[],
  surfaces: Record<string, string>,
): PrivacyLeakFinding[] {
  const findings: PrivacyLeakFinding[] = [];
  for (const [surface, content] of Object.entries(surfaces)) {
    if (!content) continue;
    for (const sentinel of sentinels) {
      if (sentinel && content.includes(sentinel)) {
        findings.push({ surface, sentinel });
      }
    }
  }
  return findings;
}

/**
 * Asserts zero privacy canary leaks across all inspected surfaces or throws a descriptive error.
 * Used by integration and Playwright tests to fail fast on any private-data exposure.
 */
export function assertNoPrivacyLeaks(
  sentinels: string[],
  surfaces: Record<string, string>,
): void {
  const leaks = scanForPrivacyLeaks(sentinels, surfaces);
  if (leaks.length > 0) {
    const summary = leaks
      .map((leak) => `${leak.surface} leaked "${leak.sentinel}"`)
      .join("; ");
    throw new Error(`Privacy canary leak detected: ${summary}`);
  }
}
