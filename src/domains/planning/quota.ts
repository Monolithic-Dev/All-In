/**
 * @file Pure solve snapshot fingerprinting, lifetime quota, 60s cooldown, and stale-finalize guard.
 * Usage: Import in `src/domains/occasions/planning.ts` and unit tests to enforce D07/T17/T18/T43/T50.
 */
import { createHmac } from "node:crypto";

export const MAX_DISTINCT_SNAPSHOTS = 3;
export const SOLVE_COOLDOWN_MS = 60_000;

export type SolveRunStatus = "PENDING" | "SETTLED" | "FAILED";

export interface SnapshotFingerprintInput {
  occasionId: string;
  batchId: string;
  rev: number;
  solverVersion: string;
  memberInputVersions: readonly { memberId: string; inputVersion: number }[];
}

export interface SolveRunLedgerEntry {
  runId: string;
  fingerprint: string;
  status: SolveRunStatus;
  createdAtMs: number;
}

export type SolveQuotaDecision =
  | { action: "COMPUTE" }
  | { action: "REPLAY"; runId: string }
  | { action: "COOLDOWN"; retryAfterSec: number }
  | { action: "QUOTA_EXCEEDED" };

/**
 * Computes a deterministic HMAC-SHA256 hex digest for a solve snapshot.
 * Sorts member input versions by memberId so roster ordering never alters the fingerprint.
 */
export function computeSnapshotFingerprint(
  input: SnapshotFingerprintInput,
  hmacKey: string,
): string {
  const sortedMembers = [...input.memberInputVersions]
    .sort((a, b) => (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0))
    .map((m) => `${m.memberId}:${m.inputVersion}`)
    .join(",");

  const canonical = [
    input.occasionId,
    input.batchId,
    String(input.rev),
    input.solverVersion,
    sortedMembers,
  ].join("|");

  return createHmac("sha256", hmacKey).update(canonical).digest("hex");
}

/**
 * Evaluates whether a solve request should replay cached handles, wait for the
 * 60-second cooldown between distinct snapshots, reject for lifetime quota, or compute.
 */
export function evaluateSolveQuota(
  ledger: readonly SolveRunLedgerEntry[],
  fingerprint: string,
  nowMs: number,
): SolveQuotaDecision {
  const settledMatch = ledger.find(
    (entry) => entry.fingerprint === fingerprint && entry.status === "SETTLED",
  );
  if (settledMatch) {
    return { action: "REPLAY", runId: settledMatch.runId };
  }

  const distinctFingerprints = new Set(ledger.map((entry) => entry.fingerprint));
  if (distinctFingerprints.size >= MAX_DISTINCT_SNAPSHOTS) {
    return { action: "QUOTA_EXCEEDED" };
  }

  let latestCreatedAtMs = 0;
  for (const entry of ledger) {
    if (entry.createdAtMs > latestCreatedAtMs) {
      latestCreatedAtMs = entry.createdAtMs;
    }
  }

  if (ledger.length > 0 && nowMs - latestCreatedAtMs < SOLVE_COOLDOWN_MS) {
    const remainingMs = SOLVE_COOLDOWN_MS - (nowMs - latestCreatedAtMs);
    return { action: "COOLDOWN", retryAfterSec: Math.max(1, Math.ceil(remainingMs / 1000)) };
  }

  return { action: "COMPUTE" };
}

/**
 * Guards against finalizing a PENDING solve run whose snapshot revision or
 * fingerprint changed while computation was in flight.
 */
export function canFinalizeSolveRun(
  claim: { status: SolveRunStatus; snapshotRev: number; fingerprint: string },
  current: { currentRev: number; currentFingerprint: string },
): boolean {
  return (
    claim.status === "PENDING" &&
    claim.snapshotRev === current.currentRev &&
    claim.fingerprint === current.currentFingerprint
  );
}
