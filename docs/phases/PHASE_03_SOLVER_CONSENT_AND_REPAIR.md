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
### Files and contracts
`planning/domain/{types,feasibility,rank,solve,canonical}.ts`, `planning/application/{snapshot,solve-event,propose}.ts`, `evidence/domain/facts.ts`, `consent/application/{decide,invalidate}.ts`, `receipts/application/simulate.ts`, `tests/{unit,property,integration}/planning/`, `scripts/benchmark-solver.ts`. Pure `solve(snapshot,now): SolveResult`; `classifyBundle(member,candidate,bundle,now): PASS|FAIL|UNKNOWN`; `rankCandidates` deterministic; `invalidate(tx,event,reason)` common transaction helper. Use doc08 exact equations and source labels.
### Tasks
1. Normalize mandatory components meal/tax/fee/travel/nonredeemable booking; known zero explicit, unknown distinct; exclude paid/redeemable deals. Validate evidence observed/expiry, independent capacity >= roster, permission, dietary/meal adequacy, route bounds and time windows, no midnight crossing. For each member choose passing bundle max preference score then smaller upper cost then stable ID. No passing bundle -> FAIL if all known infeasible else UNKNOWN. Shared FAIL dominates unknown; only all PASS proposed. Rank minimal venue change then absolute start delta, max-min preference then sum, evidence validity and stable IDs. Return <=3 redacted candidates, no score/count/slack. Cap 30 venues×7 slots×12×20. No LLM in solver.
2. Snapshot frozen roster, input versions and immutable batch; solve outside transaction; proposal locks event, rechecks rev/batch, recomputes candidate, HMAC canonical roster/assignments/facts/version/expiry, stores encrypted assignments and new rev. Cap three solve batches/event, 60s cooldown; cache same snapshot; no arbitrary host threshold probing. Persist cap under lock. No automatic provider calls.
3. Decision locks event, validates actor/plan/rev/expiry; accept duplicate idempotent, no rev bump, unanimous READY_SIM only; decline supersedes and increments. Input/fact/roster changes revoke approvals, receipt superseded, no reuse. Receipt unique plan, actor/action/key digest, duplicate returns same or explicit superseded, mismatched key 409. Repair explicit, bounded, reapprove even if same venue. No automatic group split.
### Acceptance
T03–T09/T12/T16: canonical A then B; equality boundary, zero/missing tax, expired facts, unknown capacity, denied permission, no feasible plan, stable ties. fast-check fixed seeds: PASS implies all hard constraints, budget monotonic feasibility, reorder invariance, no stale acceptance. SQL race accept vs edit and duplicate receipt; no inconsistent READY_SIM. Benchmark synthetic max size warmup then >=100 runs, record p95/hardware; target 500ms, fixture route 1s, not claim if missed. Commit `feat: implement evidence-bound group repair`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
