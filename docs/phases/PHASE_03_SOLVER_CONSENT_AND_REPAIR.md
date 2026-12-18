# Phase 03 — Solver Consent And Repair

**Branch:** `feat/03-planner-repair`
**Prerequisite:** accepted Phase 02 handoff (research lane may run in parallel)

## Original approved brief
# Phase 03 — Core intelligence, consent and repair
**Prompt:** Read docs 06–08,10; port reference rules to pure TS. No external writes.
1. Strict normalized fact model source/observed/expiry; explicit mandatory zeros, unknown distinct. Money paise, UTC/IST, permission, meal adequacy, restrictions, time bounds and party capacity.
2. Enumeration, member best passing bundle, lexicographic min-change then max-min and aggregate score, stable ties, ≤3. No actor count/reason in shared DTO. Canonicalize, property tests, benchmark.
3. Immutable batch, cap 3 and 60s cooldown, cache same snapshot, no host arbitrary price probing. Recompute on propose; HMAC binds rev and facts. 
4. Lock per event; approval exact current revision, duplicate accept safe, declines/expiry/withdraw invalidate. READY_SIM unanimous only. Sim receipt idempotency and superseded history.
5. Repair canonical price change A->B, old approve 409, new approvals; unknown tax/capacity and no-plan. 
**Gate:** T03–T09,T12,T16 including props/concurrency and actual p95/hardware. Zero hard violations. If no suitable prices, don't weaken feasibility. Branch feat/03-planner-repair; commit feat: implement evidence-bound group repair.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_03.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Normative cross-references (Docs 15–24)
Read `docs/General docs/08_OPTIMISATION_AND_AI_METHODOLOGY.md`, `15_IMPLEMENTATION_DECISION_REGISTER.md` (D07–D15, D19, D20), `16_DOMAIN_STATE_AND_TRANSACTION_SPEC.md`, `19_SOLVER_EVIDENCE_AND_MCP_IMPLEMENTATION.md`, and `21_TEST_CASES_AND_RELEASE_EVIDENCE.md`.
- **Full private constraint & fact schemas (doc17/19):**
  - Member input: `budgetPaise` (`0..1,000,000`), `acceptedMealTypes` (`VEGETARIAN`, `VEGAN`, `EGG`, `NON_VEGETARIAN`, `ANY_COMPLETE`), `restrictions` (`VEGETARIAN_ONLY`, `VEGAN_ONLY`, `NO_EGG`, `NO_NUTS`, `OTHER_UNVERIFIED`), `preferredTags` (`SOUTH_INDIAN`, `NORTH_INDIAN`, `CHINESE`, `CONTINENTAL`, `SNACKS`, `BEVERAGES`, `OTHER` -> ranked score `100,80,60,40,20`, default `50`), `windowStart`, `windowEnd`, `returnBy` (nullable), `outboundUpperMin`, `returnUpperMin`, `transportUpperPaise`, `permitted`, `confirmed: true`.
  - Cost formula (integer paise): `U(i,c,m) = mealPaise + taxPaise + mandatoryFeePaise + max(candTravelPaise, memberTransportUpperPaise) + bookingPaise` (must be `0` with explicit proof in P0; paid/redeemable deals -> `UNKNOWN`). Missing/contested/expired component -> `UNKNOWN`, never `0`.
  - Time formula (UTC epoch minutes, same IST date, no midnight crossing): `departure = slotStart - max(candOutboundMin, memberOutboundUpperMin) >= windowStart` and `returnUpper = slotStart + durationMin + max(candReturnMin, memberReturnUpperMin) + bufferMin <= min(windowEnd, returnBy)`.
- **Three-valued feasibility & lexicographic ranking (doc08/19):**
  - Classify each bundle, member, and candidate (`PASS` / `FAIL` / `UNKNOWN`). Unknown tax, unknown diet/allergy proof, unknown party capacity (`>= roster`), expired (`now >= expiresAt`), or contested fact -> `UNKNOWN`. No passing candidate -> `NEEDS_EVIDENCE` if any candidate `UNKNOWN`, else `UNRESOLVED`.
  - Pick each member's best passing bundle by `(score desc, U asc, bundleId asc)`.
  - Rank passing candidates by `(venueChanged 0/1, startDeltaAbsMin asc, -min_i score_i, -sum_i score_i, -expiryEpochMin, venueId asc, slotId asc)` and return **<= 3 redacted candidates** with **opaque UUID handles** (`candidateId`).
- **Solve quota, proposal, consent & repair (D07–D13, doc16/19):**
  - Snapshot fingerprint = keyed HMAC of sorted roster/inputVersions, shared intent, immutable batch hash, solverVersion, and rev.
  - At most **3 distinct solved snapshots** per occasion lifetime (not reset on reopen) with **>= 60s cooldown** between distinct snapshots; exact same snapshot replays cached handles without spending quota.
  - `POST /occasions/:id/proposals` recomputes chosen `candidateId` under lock, creates `plan` with canonical `HMAC-SHA256`, encrypts per-member `assignment`, bumps `rev`, clears prior approvals.
  - `POST /occasions/:id/repair` transitions `STALE`/`UNRESOLVED`/`NEEDS_EVIDENCE` back to `READY_TO_PLAN` explicitly.

### Existing codebase audit (`src/` vs specification)
- **Already present:** `src/domains/planning/solver.ts` (basic integer-paise check on 1 candidate), `src/domains/occasions/service.ts` (`runSolve`, `submitConsent`, `issueSimulatedReceipt`), `tests/unit/solver.test.ts`, `tests/integration/repair.test.ts`.
- **Gaps to fix in Phase 03:**
  1. `solver.ts` currently inspects only `candidates[0]` for capacity/slot, omits `ROUTE` & `DIET` facts, omits `UNKNOWN` distinction for expired/contested/missing tax/paid deals, omits `outboundUpperMin`/`returnUpperMin`/`bufferMin`/`returnBy` & same-IST-date check, and omits `preferredTags` scoring + minimal-change + least-misery ranking across multiple venue-slot pairs.
  2. `service.ts` currently auto-proposes inside `runSolve` instead of returning up to 3 opaque candidate handles (`solve_run`) and requiring explicit `POST /occasions/:id/proposals`; also lacks the 3-snapshot lifetime cap & 60s cooldown (`D07`), `PENDING`/`SETTLED`/`FAILED` `solve_run` handling (`T43`/`T50`), and `POST /occasions/:id/repair`.
  3. Receipt idempotency in `service.ts` needs `request_digest` conflict check (`409 IDEMPOTENCY_CONFLICT` on key reuse with different body) and safe historical `GET /occasions/:id/receipt` with `superseded` flag (`D05`, `D13`).
  4. Missing `scripts/change-fixture-price.ts` CLI (for canonical Bistro A `₹239 -> ₹299` price change -> Bistro B `₹240` repair) and `scripts/benchmark-solver.ts` (`T41`: 30×7×12×20 = 50,400 checks).

### Files and contracts
Refactor/expand `src/domains/planning/{types,feasibility,rank,solver,canonical}.ts`, `src/domains/occasions/service.ts` (or split `consent`/`receipts`/`planning` services), `src/app/api/v1/occasions/[id]/{solve,proposals,repair,sim-receipt,receipt}/route.ts`, `fixtures/demo_scenario.json`, `scripts/{change-fixture-price,benchmark-solver}.ts`, `tests/unit/solver.test.ts` (+ `fast-check` property tests), and `tests/integration/{repair,concurrency}.test.ts`.
### Tasks
1. Upgrade `src/domains/planning/` to the full deterministic kernel (`PASS`/`FAIL`/`UNKNOWN`, all cost/time/diet/capacity/expiry rules, `preferredTags` scoring, minimal-change + least-misery ranking, <= 3 redacted candidates).
2. Wire `solve_run` quota (3 distinct snapshots, 60s cooldown, cache replay, stale finalize guard `T43`/`T50`), `POST /proposals` recompute + encrypted assignments + `HMAC-SHA256`, and `POST /repair`.
3. Harden `decide` (idempotent accept, decline -> `UNRESOLVED` + rev bump, effective `STALE` on expired facts) and `sim-receipt` (`request_digest` `409` check, `GET /receipt` superseded flag).
4. Add `fast-check` property tests (`T16`, `T20–T23`), concurrency race tests (`T24–T30`, `T43`, `T50`), `scripts/change-fixture-price.ts`, and `scripts/benchmark-solver.ts` (`T41`).
### Acceptance
All of `T14–T30`, `T41`, `T43–T45`, `T50` pass: canonical Bistro A (`₹239`) -> price change (`₹299`) -> `STALE` (`409` on old accept) -> repair to Bistro B (`₹240`) -> unanimous re-approval -> `SIM-` receipt; zero hard violations; actual benchmark p95 recorded on real hardware. Commit `feat: implement evidence-bound group repair`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
