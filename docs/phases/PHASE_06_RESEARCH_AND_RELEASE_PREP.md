# Phase 06 — Research And Release Prep

**Branch:** `docs/06-research`
**Prerequisite:** accepted Phase 05 handoff (research lane may run in parallel)

## Original approved brief
# Phase 06 — Evidence-driven evaluation and business case
**Prompt:** Read docs 02,03,12–14, actual consented data only. Fieldwork parallel phase00. No fabrication.
1. Confirm rules/eligibility/deadline, gather real incidents, counts, merchant evidence/permissions. If no data, request teammate collection, report missing.
2. Clean/code actual responses and incident deduplication, descriptive counts/intervals and qualitative coding, suppress small cells, disconfirming cases. Optional uv/Python/DuckDB for de-identified analysis. 
3. Compare simple private poll + Dineout against AllIn using counterbalanced same-fixture tasks. Record actual success, time, privacy, failures; if gate fails seek team decision. 
4. Recalculate financial assumptions with measured inputs only where available; incremental actual transactions not stated willingness. Pilot conservative; no fake commercial model.
5. Draft exact five-slide narrative and walkthrough with actual evidence/limitations, mode labels, private access.
**Gate:** T17 actual evidence or blocker, economics reproducible, five-slide outline and truthful script. Branch docs/06-research; commit docs: incorporate consented validation and business model. No claim of validation without data.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_06.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Files and contracts
`research/README.md`, de-identified copies of templates, `research/analysis/` optional uv/Python/DuckDB, `engineering/reports/{CAMPUS_VALIDATION,ECONOMICS,DEMO_SCRIPT}.md`, private pitch outline. Do not commit raw identifiable responses or provider data. Fieldwork starts parallel phase00; this phase analyses actual evidence only.
### Tasks
1. Confirm eligibility, deadline and publication rules from official portal. Use doc03 neutral consented survey/interview and matched tasks; actual campus permission, incidents, merchant quotes and capacity evidence. If no data, leave templates blank and report blocker. Do not infer demand from international studies or fictional demo.
2. Deduplicate incident IDs, validate missing values, code affordability vs time vs other, report denominators, descriptive counts/intervals and disconfirming cases; suppress small cells, no identity linkage. Compare manual search, private poll + same candidates, AllIn with counterbalanced tasks, same info; measure all-group completion, hard violations, latency, privacy, failures. Apply doc03 gates unchanged; if weak, disclose and seek team decision rather than lower thresholds.
3. Reproduce doc02 financial model using `verification/economics.py`; replace assumptions only with actual justified inputs, distinguish stated intent vs completed incremental bookings, cannibalisation, merchant and platform contribution. Low/base/high sensitivity, no internal Swiggy margin claim. Prepare five-slide narrative and walkthrough using actual evidence and clearly fictional scenario; no public share.
### Acceptance
T17: actual consented evidence or explicit blocker, reproducible economics, matched baseline results if obtained, truthful pitch outline. Commit `docs: incorporate consented validation and business model`. No claim of validated demand without data.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
