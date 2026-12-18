# Phase 07 — Final Regression And Submission

**Branch:** `release/allin-competition`
**Prerequisite:** accepted Phase 06 handoff (research lane may run in parallel)

## Original approved brief
# Phase 07 — Release verification, video and submission
**Prompt:** Read docs 10–13, earlier actual reports; independent QA. No new scope/public deploy. No submission without team instruction.
1. Clean clone private release, frozen deps, compose/migrate/seed. Full CI and local tests; inspect actual mobile/desktop, fix functional/visual bugs. Check source labels, role isolation, no provider mutation.
2. Replay video flow, restart/offline, no plan, stale consent, superseded receipt, duplicate action. Stub only if no authorised live read. Genuine results. Verify README commands.
3. Private MP4, remove secrets/identities, fixture labels, no real reservation; backup. Prepare ≤5-slide PDF actual evidence vs assumptions, check pages/legibility, organiser access as required, no public showcase.
4. Check portal format/time/team email, registered team, review checklist; team approves and submits manually or explicitly requests help. Genuine receipt only if obtained.
**Gate:** T18 plus all P0 tests, no critical/high open, research truth check, actual file opens, backup known commit. Branch release/allin-competition, fix commits, tag v0.1.0-demo private after pass. Report pending issues. Stop.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_07.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Normative cross-references (Docs 15–24)
Read `docs/General docs/10_SECURITY_RELIABILITY_AND_TESTING.md`, `12_COMPETITION_SUBMISSION_AND_JURY_PLAYBOOK.md`, `21_TEST_CASES_AND_RELEASE_EVIDENCE.md` (`T01–T50`, gates `G0–G7`), `22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md`, and `24_REQUIREMENTS_TO_ACCEPTANCE_MATRIX.md`.
- **Contract & dossier verification:** Run `python docs/verification/check_dossier.py`, `python docs/verification/reference_rules.py`, `python docs/verification/economics.py`, AND `T46` OpenAPI conformance tests verifying all 26 operations in `docs/contracts/openapi.json` against Next.js route handlers.
- **Full 50-case ledger (`T01–T50`):** Every test case in doc21 must be mapped in `engineering/reports/FINAL_ACCEPTANCE.md` with actual command, date, commit hash, and `PASS`/`FAIL`/`BLOCKED` status.

### Existing codebase audit (`docs/` & `src/` vs specification)
- **Already present:** `README.md`, `.github/workflows/ci.yml`, `tests/unit/*`, `tests/integration/*`.
- **Missing / Pending execution:** `engineering/handoffs/PHASE_00..07.md`, `engineering/reports/{FINAL_ACCEPTANCE,RELEASE_RUNBOOK,KNOWN_LIMITATIONS}.md`, OpenAPI conformance suite (`T46`), Playwright E2E regression (`T33`, `T34`, `T40`, `T44`, `T48`), clean-clone verification (`T47`), demo MP4 recording, and 5-slide PDF.

### Files and contracts
`engineering/handoffs/PHASE_00..07.md`, `engineering/reports/{FINAL_ACCEPTANCE,RELEASE_RUNBOOK,KNOWN_LIMITATIONS}.md`, `tests/contract/openapi.test.ts` (`T46`), `README.md`, private demo MP4 + 5-slide PDF (outside public repo).
### Tasks
1. Clean-clone rehearsal (`T47`): `pnpm install --frozen-lockfile`, `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed:fixture`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`, `pnpm start`, plus `pnpm audit` and `check_dossier.py`.
2. Run full 50-test matrix (`T01–T50`) including OpenAPI contract test (`T46`), 6-context demo rehearsal (`T34` Bistro A -> price change -> Bistro B -> unanimous re-approval -> `SIM-` receipt), and failure rehearsals (`T32`, `T37`, `T39`, `T42`, `T43`).
3. Record private demo video (`2–3 min` with unmistakable `FIXTURE` and `SIMULATED — No reservation made` labels), finalize `<=5`-slide PDF, verify portal format/deadline/team eligibility, and archive release record (`ENGINEERING_TEMPLATES/RELEASE_RECORD_TEMPLATE.md`).
4. Tag `v0.1.0-demo` privately only after all P0 gates pass (`G0–G7`); user submits manually.
### Acceptance
`T46`, `T47`, `T48`, `T01–T50` complete and truthfully logged; zero critical/high privacy or integrity defects; backup MP4/PDF open cleanly; no real bookings or public leaks. Commit `docs: record verified competition release`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
