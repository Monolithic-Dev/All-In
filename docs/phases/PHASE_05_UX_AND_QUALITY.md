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
### Normative cross-references (Docs 15–24)
Read `docs/General docs/09_PREMIUM_UX_AND_DESIGN_SYSTEM.md`, `17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md`, `20_SCREEN_BY_SCREEN_EXPERIENCE.md`, and `21_TEST_CASES_AND_RELEASE_EVIDENCE.md`.
- **Warm student design system (doc09/20):** Warm ivory `#FAF7F2`, ink `#18201E`, surface `#FFFFFF`, deep teal `#17615B`, forest `#0E5349`, accent apricot `#F4B36C` (dark text only on apricot), warning `#8A4B0F` on `#FFF2DA`, error `#9B2931` on `#FFF0F0`, border `#DDDCD3`; self-hosted sans/tabular numeric typography, `44px` minimum CTA height, `120–220ms` motion respecting `prefers-reduced-motion`.
- **Complete `U01–U15` screen wireflow (doc09/20):**
  - `U01 /` (zero registration wall: Create an outing / Join from invite), `U02 /new` (2-step wizard), `U03 /o/[id]` (Host lobby: roster size only, invite copy/revoke, freeze), `U04 /join` (fragment exchange + adult consent), `U05 /o/[id]/me` (private INR keypad + meal/diet/time/travel/permission), `U06 /o/[id]/discover`, `U07 /o/[id]/evidence`, `U08 /o/[id]/plans` (max 3 redacted candidates), `U09 /o/[id]/review` (own breakdown + Accept/Decline), `U10 /o/[id]/agreement` (generic waiting/ready status, no vote counts), `U11 /o/[id]/repair` (version superseded banner + recovery), `U12 /o/[id]/receipt` ("SIMULATED — No reservation made", refresh-safe via `GET /receipt`), `U13 /o/[id]/closed`, `U14 /o/[id]/privacy`, `U15` CLI fixture controls.
- **Client behavioral invariants (doc17/20):** Visible-tab polling every `3s` (backoff to `15s` on error; stop offscreen/terminal); focus revalidation; never overwrite unsaved edits on poll; no `localStorage`/`sessionStorage` persistence of private values; `aria-live="polite"` status announcements; optional login/dashboard (`Phase 08`) must NEVER block `U01 -> /new` or `U04 /join`.

### Existing codebase audit (`src/` vs specification)
- **Already present:** `src/app/{page,dashboard,integrations,login,signup,profile}/page.tsx`, `src/app/o/[id]/page.tsx`, `src/components/{Navbar,ThemeToggle}.tsx`, `framer-motion` + Tailwind v4.
- **Gaps to fix in Phase 05:**
  1. Current UI uses a dark/amber/orange dashboard style (`/` links to `/dashboard` & `/integrations`) and combines the whole occasion flow into a single `src/app/o/[id]/page.tsx` showing `confirmedInputCount` and `approvalCounts`.
  2. Missing dedicated routes `/new`, `/join`, and `/o/[id]/{me,discover,evidence,plans,review,agreement,repair,receipt,closed,privacy}` (`U02–U14`), missing `ModeBanner` / `EvidenceLabel` / `PersonalBreakdown` / `ReceiptCard` component separation, missing `X-CSRF-Token` + `expectedRev` client API wrapper, and missing `3s` visible-tab polling with focus revalidation.
  3. Missing Playwright 6-context E2E (`T33`, `T34`, `T40`, `T44`, `T48`) across `360×800`, `390×844`, `768×1024`, `1440×900`, `200%` zoom, keyboard navigation, and `prefers-reduced-motion`.

### Files and contracts
Create/update `src/app/globals.css`, `src/shared/api/client.ts`, `src/components/{ModeBanner,EvidenceBadge,EventSummary,InviteCard,PrivateBudgetInput,MealPreferenceField,TimeWindow,PlanCard,PersonalBreakdown,ConsentActions,StatusPanel,RecoveryNotice,ReceiptCard,ErrorBanner,Skeleton,EmptyState,ConfirmDialog}.tsx`, `src/app/{page,new,join}/page.tsx`, `src/app/o/[id]/{page,me,discover,evidence,plans,review,agreement,repair,receipt,closed,privacy}/page.tsx`, and `tests/e2e/{vertical,repair,privacy,a11y}.spec.ts`.
### Tasks
1. Implement doc09 warm ivory/deep-teal design tokens (`globals.css`), accessible primitives, and persistent `ModeBanner` + `EvidenceBadge` components (preserving optional theme toggle compatibility).
2. Build shared typed same-origin API client (`X-CSRF-Token`, `expectedRev`, `Idempotency-Key`, abort-on-navigation, `3s` visible polling + focus revalidation, zero `localStorage` for private values).
3. Wire all `U01–U14` routes with zero private leaks (`Shared` DTO only on host/group screens, `OwnProposal` only on `/review`, zero registration wall on `/` and `/join`).
4. Run full 6-context Playwright journey (`T33`, `T34`, `T44`, `T48`) + responsive/accessibility suite (`T40`: `360/390/768/1440`, `200%` zoom, keyboard-only, `prefers-reduced-motion`, axe checks) and capture private synthetic screenshots.
### Acceptance
`T33`, `T34`, `T40`, `T44`, `T48` plus `T01–T32` regressions pass; zero private data in host DOM/network/storage; unmistakable `FIXTURE` and `SIMULATED` labels on every screen; zero horizontal overflow or clipped CTAs. Commit `feat: polish and verify full AllIn journey`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
