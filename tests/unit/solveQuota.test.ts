import { describe, it, expect } from "vitest";
import {
  MAX_DISTINCT_SNAPSHOTS,
  SOLVE_COOLDOWN_MS,
  computeSnapshotFingerprint,
  evaluateSolveQuota,
  canFinalizeSolveRun,
  type SolveRunLedgerEntry,
} from "@/domains/planning/quota";

const BASE_TIME_MS = Date.parse("2026-12-19T06:00:00Z");

describe("Solve quota, 60s cooldown, cache replay, and stale finalize guard", () => {
  it("computes a deterministic HMAC fingerprint invariant to member ordering", () => {
    const fpA = computeSnapshotFingerprint(
      {
        occasionId: "occ-1",
        batchId: "batch-1",
        rev: 2,
        solverVersion: "v3",
        memberInputVersions: [
          { memberId: "m1", inputVersion: 1 },
          { memberId: "m2", inputVersion: 3 },
        ],
      },
      "secret-key",
    );
    const fpB = computeSnapshotFingerprint(
      {
        occasionId: "occ-1",
        batchId: "batch-1",
        rev: 2,
        solverVersion: "v3",
        memberInputVersions: [
          { memberId: "m2", inputVersion: 3 },
          { memberId: "m1", inputVersion: 1 },
        ],
      },
      "secret-key",
    );
    const fpDiffRev = computeSnapshotFingerprint(
      {
        occasionId: "occ-1",
        batchId: "batch-1",
        rev: 3,
        solverVersion: "v3",
        memberInputVersions: [
          { memberId: "m1", inputVersion: 1 },
          { memberId: "m2", inputVersion: 3 },
        ],
      },
      "secret-key",
    );

    expect(fpA).toBe(fpB);
    expect(fpA).not.toBe(fpDiffRev);
    expect(MAX_DISTINCT_SNAPSHOTS).toBe(3);
    expect(SOLVE_COOLDOWN_MS).toBe(60_000);
  });

  it("allows computing the first snapshot when ledger is empty", () => {
    const decision = evaluateSolveQuota([], "fp-1", BASE_TIME_MS);
    expect(decision).toEqual({ action: "COMPUTE" });
  });

  it("replays cached handles for the exact same settled snapshot without spending quota or hitting cooldown", () => {
    const ledger: SolveRunLedgerEntry[] = [
      {
        runId: "run-1",
        fingerprint: "fp-1",
        status: "SETTLED",
        createdAtMs: BASE_TIME_MS,
      },
    ];
    const decision = evaluateSolveQuota(ledger, "fp-1", BASE_TIME_MS + 5_000);
    expect(decision).toEqual({ action: "REPLAY", runId: "run-1" });
  });

  it("enforces 60s cooldown between distinct snapshots", () => {
    const ledger: SolveRunLedgerEntry[] = [
      {
        runId: "run-1",
        fingerprint: "fp-1",
        status: "SETTLED",
        createdAtMs: BASE_TIME_MS,
      },
    ];

    const tooSoon = evaluateSolveQuota(ledger, "fp-2", BASE_TIME_MS + 59_000);
    expect(tooSoon.action).toBe("COOLDOWN");
    if (tooSoon.action === "COOLDOWN") {
      expect(tooSoon.retryAfterSec).toBe(1);
    }

    const afterCooldown = evaluateSolveQuota(ledger, "fp-2", BASE_TIME_MS + 60_000);
    expect(afterCooldown).toEqual({ action: "COMPUTE" });
  });

  it("enforces lifetime cap of 3 distinct snapshots across SETTLED, FAILED, and PENDING runs", () => {
    const ledger: SolveRunLedgerEntry[] = [
      { runId: "r1", fingerprint: "fp-1", status: "SETTLED", createdAtMs: BASE_TIME_MS },
      { runId: "r2", fingerprint: "fp-2", status: "FAILED", createdAtMs: BASE_TIME_MS + 60_000 },
      { runId: "r3", fingerprint: "fp-3", status: "PENDING", createdAtMs: BASE_TIME_MS + 120_000 },
    ];

    // 4th distinct snapshot must be rejected even well after cooldown
    expect(evaluateSolveQuota(ledger, "fp-4", BASE_TIME_MS + 300_000)).toEqual({
      action: "QUOTA_EXCEEDED",
    });

    // Exact replay of settled fp-1 is still allowed without spending extra quota
    expect(evaluateSolveQuota(ledger, "fp-1", BASE_TIME_MS + 300_000)).toEqual({
      action: "REPLAY",
      runId: "r1",
    });
  });

  it("guards stale finalize when occasion rev or snapshot fingerprint changed while PENDING", () => {
    expect(
      canFinalizeSolveRun(
        { status: "PENDING", snapshotRev: 2, fingerprint: "fp-1" },
        { currentRev: 2, currentFingerprint: "fp-1" },
      ),
    ).toBe(true);

    expect(
      canFinalizeSolveRun(
        { status: "PENDING", snapshotRev: 2, fingerprint: "fp-1" },
        { currentRev: 3, currentFingerprint: "fp-1" },
      ),
    ).toBe(false);

    expect(
      canFinalizeSolveRun(
        { status: "PENDING", snapshotRev: 2, fingerprint: "fp-1" },
        { currentRev: 2, currentFingerprint: "fp-2" },
      ),
    ).toBe(false);

    expect(
      canFinalizeSolveRun(
        { status: "SETTLED", snapshotRev: 2, fingerprint: "fp-1" },
        { currentRev: 2, currentFingerprint: "fp-1" },
      ),
    ).toBe(false);
  });
});
