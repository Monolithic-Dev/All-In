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
### Normative cross-references (Docs 15–24)
Read `docs/General docs/02_BUSINESS_AND_COMMERCIAL_FEASIBILITY.md`, `03_CAMPUS_VALIDATION_AND_EVALUATION.md`, `12_COMPETITION_SUBMISSION_AND_JURY_PLAYBOOK.md`, `14_EVIDENCE_REGISTER.md`, and `23_FIELD_RESEARCH_AND_SUBMISSION_EXECUTION.md`.
- **Strict honesty boundary:** All CSVs in `docs/templates/` (`survey.csv`, `incidents.csv`, `concept_tasks.csv`, `venues.csv`) are currently header-only blank templates. Never invent responses, quotes, or pilot outcomes. If primary campus fieldwork is pending or partial, report exact `n` or mark `PENDING/BLOCKED`.
- **Validation thresholds (doc03):** Target `60–100` consenting adult survey responses, `8–12` short interviews, `2–3` permissioned restaurant menu/capacity evidence sets, and `8–12` counterbalanced AB/BA concept tasks (WhatsApp poll + Dineout vs AllIn fixture).

### Existing codebase audit (`docs/` vs specification)
- **Already present:** `docs/templates/*.csv` (blank headers), `docs/templates/economic_inputs.csv`, `docs/verification/economics.py` (4 verified hypothetical arithmetic scenarios), `docs/engineering_templates/RESEARCH_EVIDENCE_TEMPLATE.md`.
- **Missing / Pending execution:** Real consented campus survey/interview/venue data, paired concept task recordings (`T17`), `engineering/reports/{CAMPUS_VALIDATION,ECONOMICS,DEMO_SCRIPT}.md`, and the 5-slide PDF narrative outline.

### Files and contracts
`research/README.md` (private/de-identified only), `engineering/reports/{CAMPUS_VALIDATION,ECONOMICS,DEMO_SCRIPT}.md`, `docs/verification/economics.py`, `docs/templates/*.csv` (keep blank in public/shared templates; store de-identified summaries only).
### Tasks
1. Confirm official Food for Thought 2.0 portal eligibility, team registration, deadline, and artifact format. Collect real consented adult campus surveys (`survey.csv`), interviews (`incidents.csv`), and restaurant menu/capacity facts (`venues.csv`) — or record explicit blocker if unavailable.
2. Run counterbalanced AB/BA paired concept tests (`concept_tasks.csv`) comparing manual budget poll + Dineout vs AllIn fixture; report decision time, hard violations, privacy incidents, and failure codes (`T17`).
3. Run `python docs/verification/economics.py` and document sensitivity analysis (`Low`, `Base`, `High`, `PassDay comparator`), substituting only verified inputs where observed.
4. Draft the exact `<=5`-slide deck narrative and `120–165s` demo script strictly separating real observed facts from fictional walkthroughs (`Bistro A -> Bistro B`).
### Acceptance
`T17`: genuine consented evidence (or candid documented blocker), reproducible `economics.py` output, truthful 5-slide outline and demo script with zero fabricated numbers. Commit `docs: incorporate consented validation and business model`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
