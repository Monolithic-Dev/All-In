# Phase 01 — Vertical Slice

**Branch:** `feat/01-vertical-slice`
**Prerequisite:** accepted Phase 00 handoff (research lane may run in parallel)

## Original approved brief
# Phase 01 — Four-hour fixture vertical slice
**Prompt:** Read docs 01,04,06–09. Inspect Phase00 outputs. Build narrow end-to-end path before polish; no provider network or real transactions. Use canonical demo_scenario.json.
1. Real routes: event/host session, unique invite/redeem, own private input, freeze, generic status. Isolated cookies and object auth from start; Phase02 hardens. Transactions/rev; migrations for inputs/plans, encrypted private fields and hashed tokens from doc06.
2. Import fictional venue/slot/menu/travel/capacity facts with injected clock. Fixture adapter source labels, bounded immutable batch. Exact finite robust money/time solver for canonical scenario; unknown conditional. No client authority.
3. Functional host create/lobby, member form, shortlist, propose, own review/acceptance and generic agreement. Independent contexts; only fictional seeds. 
4. Transactional local SIM receipt idempotency and explicit "no reservation made". Material change via local fixture CLI or member edit revokes approvals; no-plan state. Mode always visible.
5. E2E two independent contexts and six synthetic members; basic 390px layout, actual privacy fields. 
**Gate:** runnable from clean seed, host/member real flows, alternative, unanimous consent, SIM, changed input invalidates, no plan abstains. T01–T09 basic paths + T12 smoke, lint/typecheck/build. If exceeds four hours, continue core before extras. Branch feat/01-vertical-slice; commit feat: deliver fixture group journey.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_01.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Files and interfaces
`src/domains/occasions/application/{create,freeze,read}.ts`, `participants/application/{invite,redeem,update-input}.ts`, `auth/application/session.ts`, `evidence/infrastructure/fixture.ts`, `planning/domain/solve.ts`, `consent/application/{propose,decide}.ts`, `receipts/application/simulate.ts`; `src/app/api/v1/` routes matching doc07, `src/app/o/[id]/` pages matching doc09, `src/app/join/page.tsx`, `drizzle/0002*` through `0004*` as needed. Use `Actor {memberId,occasionId,role}`, `ExpectedRev`, `Clock.now()`, `SharedOccasionDTO`, `OwnInputDTO`, `CandidateSummary`, `OwnProposalDTO` with strict schemas; no raw DB rows to client.
### Four-hour critical path
1. Implement POST occasions, invites, redeem, GET shared/me, PUT me, freeze. Host is member. Random one-use token hash; fragment link exchange, clear fragment. Transaction lock occasion, target 2–12, expiry min creation+24h/start+2h, check revision; invite issuance not rev bump, redeem bumps. Cookie HttpOnly, Origin/CSRF, actor from session only. Private input encrypted AES-GCM with AAD member/occasion/version; own-only DTO. Reject stale 409 and cross-event 404. Do not postpone basic security to phase02.
2. Load canonical JSON fixture with injected clock, immutable batch; normalize explicitly known zero fees, independent capacity, time and route evidence. Solve all active members; original fails, A fits at 23900 paise, B at 24000; after A change 29900 fails lowest cap. Fixture clock only for demo, production uses real clock. Return generic unknown/no-plan, no member counts or prices in shared DTO. Implement solve/propose/own review/decision/receipt per doc07; exact proposal revision, unanimity, duplicate receipt safe. Material change supersedes old plan and receipt; use local CLI to update fixture evidence, not deployed debug endpoint.
3. UI create, lobby/invite, member constraints, discovery/evidence (fixture), plans, review, agreement, receipt, repair/closed. Use actual fetch with CSRF, no client-generated success; loading/error/expired states. Poll generic status only while visible. Host sees roster size only, not submissions/approvals. Each member sees own costs. Label simulation everywhere.
### Acceptance
Playwright independent contexts for six fictional members, create/redeem/submit/freeze/solve/propose/accept all/receipt. Assert original excluded, A selected, receipt prefix SIM-, no real reservation; change A, stale decision 409, B selected, fresh approvals. No-plan and missing tax produce no proposal. Cross-event request denied; no private values in shared response. T01–T09 basic, T12 smoke. Run integration/e2e against real isolated Postgres; save screenshots and actual outputs. Commit `feat: deliver fixture group journey`. If four hours exceeded, finish core before polish.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
