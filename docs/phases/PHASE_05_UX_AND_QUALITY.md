# Phase 05 — Ux And Quality

**Branch:** `feat/05-experience-quality`
**Prerequisite:** accepted Phase 04 handoff (research lane may run in parallel)

## Original approved brief
# Phase 05 — Premium UX, reliability and quality
**Prompt:** Read docs 04,09–11. Inspect running app, not static mock. No public deployment.
1. Build original warm visual system, hierarchy, accessible typography/spacing, responsive layout, reusable UI, mode/evidence. No private counts/clone. Replace placeholders with wired core pages.
2. Verify U01–U15, loading/empty/error/stale/expired/unknown/recovery, controls, keyboard, labels, reduced motion. Screenshots 360/390/768/1440, 200% zoom; fix overlaps/overflow.
3. E2E actual host and six synthetic member contexts, create/redeem/submit/propose/accept, price change -> repair -> new consent -> SIM receipt, no plan, decline, unknown, restart, IDOR, duplicate receipt. Provider network disabled.
4. Run lint/typecheck/unit/property/integration/e2e/build/audit. Record actual outcome, performance, redacted logs, no concealed skipped tests. 
**Gate:** T12–T16 plus T01–T11 regressions, no clipping, working no plan, unmistakable simulation, no private leak. Freeze scope. Branch feat/05-experience-quality; commit feat: polish and verify full AllIn journey.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_05.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Files and contracts
`src/app/globals.css`, `src/components/ui/`, domain UI components, `src/app/o/[id]/{discovery,evidence,plans,review,agreement,repair,receipt,closed,privacy}/page.tsx`, landing/create/join/lobby, `tests/e2e/`, `engineering/screenshots/` private synthetic only. Components ModeBanner, EvidenceLabel, EventSummary, InviteCard, PrivateBudgetInput, MealPreferenceField, TimeWindow, PlanCard, PersonalBreakdown, ConsentActions, StatusPanel, RecoveryNotice, ReceiptCard, ErrorBanner, Skeleton, EmptyState, ConfirmDialog. Props use shared or own DTO only.
### Tasks
1. Implement doc09 original warm visual system, tokens, typography, spacing, responsive layout, motion reduced preference. No Swiggy clone or misleading logo. Mobile bottom action bar safe inset, desktop two-column host; member no host rail. Persistent mode/evidence labels. No placeholder screens, fake metrics or aggregate budgets/approval counts.
2. Wire U01–U15: create validation, one-use invite copy, private input INR keypad, discovery explicit action, evidence unknown/expiry, max3 alternatives, own breakdown, exact consent, generic agreement, repair notice, SIM receipt, close/delete. Loading/empty/error/429/stale/expired states; focus invalid fields, aria-live, keyboard/modal focus return. Revalidate on focus, stop polling offscreen/terminal. Do not optimistically mark consent/receipt before server response.
3. Run full six-context fixture journey, changed price, no-plan, decline, missing evidence, restart, IDOR, duplicate receipt. Test 360/390/768/1440, 200% zoom, keyboard, contrast, reduced motion, no horizontal overflow. Capture actual screenshots, inspect and fix. Measure route p95 and local interactive target, record method; no unmeasured claims.
### Acceptance
T12–T16 plus T01–T11 regression; all P0 controls functional, no private leak, clear simulation, no clipping, accessible focus. Run lint/typecheck/unit/property/integration/e2e/build and audit; document skipped tests. Commit `feat: polish and verify full AllIn journey`. Freeze features.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
