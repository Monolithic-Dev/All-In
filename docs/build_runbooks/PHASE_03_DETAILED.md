# Phase 03: Full deterministic planning, exact consent and repair
**Implementation runbook | effort target 6–8h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_03_SOLVER_CONSENT_AND_REPAIR.md.
- Review docs08,15,16,19,21; canonical fixture. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 03, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 03.01 — Snapshot
**Implementation:** Strict domain input/fact types, minute/paise arithmetic, immutable batch hash; freeze exact target; transient decrypt, no network calls.

**Acceptance:** T14/T15.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.02 — Hard filter
**Implementation:** Implement all status truth rules and evidence TTL/date checks; cap/fees/diet/permission/return/route max; UNKNOWN never treated zero.

**Acceptance:** T20–23, boundary tests.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.03 — Ranking
**Implementation:** Max preference per independent bundle, deterministic lexicographic candidate ranking, max 3 redacted; independent property checks.

**Acceptance:** T16.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.04 — Run ledger
**Implementation:** Claim distinct snapshot with HMAC, store candidate handles/safe summary, max3 per lifetime, cooldown≥60s, exact cache replay; stale finalize rejects.

**Acceptance:** T17/T18/T43/T50.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.05 — Proposal
**Implementation:** Recompute chosen candidate, recheck lock/rev/expiry, HMAC bind assignment and evidence, transaction new plan and encrypted assignments.

**Acceptance:** T25/T13.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.06 — Consent
**Implementation:** Accept same rev idempotent, decline supersedes, no per-member counts; stale evidence effective state, materialization under lock.

**Acceptance:** T24/T26/T27.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.07 — Receipt
**Implementation:** Host only fixture local SIM reference, idempotency scope and concurrent unique, GET receipt, supersede flag.

**Acceptance:** T28–30/T44.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.08 — Repair
**Implementation:** Canonical six contexts, price A update via CLI new immutable batch, B feasible, exact fresh consent; no plan on unknown.

**Acceptance:** T34/T45.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.09 — Stress
**Implementation:** 50,400 bounded checks, benchmark with fixed test seed, compare pure reference and measure.

**Acceptance:** T41; record actual median/p95.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 03.10 — Exit
**Implementation:** Trace each invariant and tests, stop if any false PASS or old-plan acceptance.

**Acceptance:** G3.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- src/domains/planning/kernel.ts
- src/domains/planning/rank.ts
- src/domains/planning/snapshot.ts
- src/domains/consent/
- src/domains/receipts/
- fixtures/
- scripts/change-fixture-price.ts
- tests/planning/
- tests/integration/concurrency/

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm test; pnpm test:integration; pnpm test:e2e; pnpm bench:solver

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
No AI model required. If time short retain exact feasibility and repair, no additional generative agent.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
