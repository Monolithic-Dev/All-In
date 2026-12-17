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
### Files and contracts
`engineering/reports/{FINAL_ACCEPTANCE,RELEASE_RUNBOOK,KNOWN_LIMITATIONS}.md`, root README updated actual commands, private video and five-slide PDF (separate deliverables when requested), release checklist. No new scope. Independent teammate QA from clean clone.
### Tasks
1. Install frozen lockfile, configure fresh fixture env, compose/migrate/seed, run all CI commands and production build/start. Verify health/readiness, isolated DB, no provider writes, source labels, role isolation, no raw private data, dependency audit. Replay six-context journey, price change, stale consent, superseded receipt, duplicate action, no plan, expiry, restart/offline. Inspect mobile/desktop actual screenshots. Fix defects with targeted regression commits.
2. Verify private deployment only if approved; otherwise local recording sufficient. Backup synthetic seed and known commit, test restore target 15min, document actual recovery. No public tunnel or production credentials. Record private MP4 with fictional labels, no secrets/identities, no real booking; backup and playback. Prepare <=5 slides with genuine research vs assumptions, check legibility and actual file opens. Verify portal requirements and deadline; team submits manually unless explicitly requests action.
3. Trace every F01–F18/N01–N11 to test/phase or optional deferred, T01–T18 actual evidence. No open critical/high exploitable issue, all P0 pass, no fabricated metrics. Report live MCP/research blockers separately from software acceptance. Tag `v0.1.0-demo` only after gate and review; no public push.
### Acceptance
T18 clean clone and all P0 tests, actual recording playback, backup restore, submission checklist; genuine receipt only if actually obtained. Commit `docs: record verified competition release` plus fix commits. Stop after final report; no submission without instruction.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
