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
### Normative cross-references (Docs 15–24 & OpenAPI Contract)
Read `docs/General docs/15_IMPLEMENTATION_DECISION_REGISTER.md` (D01–D13), `16_DOMAIN_STATE_AND_TRANSACTION_SPEC.md`, `17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md`, `20_SCREEN_BY_SCREEN_EXPERIENCE.md`, and `docs/contracts/openapi.json`.
- **Canonical bootstrap & route alignment (D02, D03, D04, D05):**
  - `POST /api/v1/occasions` requires `adultConsent: true`, `approvedContext: true`, `mode: "FIXTURE"`, `originalLabel`/`originalStart` optional, `expiresAt = min(created + 24h, start + 2h)`, and returns `{ data: { occasionId, memberId, rev, csrf }, requestId }`.
  - `POST /api/v1/invites/redeem` requires `token` + `adultConsent: true`, rotates/sets `HttpOnly` cookie, and returns `Boot` (`occasionId`, `memberId`, `rev`, `csrf`).
  - Core vertical slice endpoints matching `openapi.json`: `POST /occasions`, `POST /invites/redeem`, `POST /occasions/:id/invites`, `GET /occasions/:id` (strict `Shared` DTO — **no `confirmedInputCount` or `approvalCounts`**), `GET/PUT /occasions/:id/me`, `POST /occasions/:id/freeze`, `POST /occasions/:id/evidence/batch`, `POST /occasions/:id/solve`, `POST /occasions/:id/proposals`, `GET /occasions/:id/proposal/me`, `POST /occasions/:id/proposals/:planId/decision`, `POST /occasions/:id/sim-receipt`, `GET /occasions/:id/receipt`.
- **Privacy boundary from day one (D06, I04):** `Shared` DTO contains only `{ occasionId, rev, state, mode, rosterSize, targetSize, title, areaLabel, startAt, originalLabel, originalStart, expiresAt }`. Never leak private budgets, submission counts, or vote counts to the host or group.

### Existing codebase audit (`src/` vs specification)
- **Already present (reuse/adapt):** `src/domains/occasions/service.ts` (core transactions, AES-256-GCM encryption, HMAC, idempotent receipt), `src/domains/planning/solver.ts`, API handlers under `src/app/api/v1/`, `src/app/o/[id]/page.tsx`, `tests/integration/vertical.test.ts`.
- **Gaps to fix in Phase 01:**
  1. Remove unauthenticated `GET /api/v1/occasions` listing of all events (privacy violation) or restrict to test/explicit own sessions only; fix `POST /occasions` & `POST /invites/redeem` schemas to enforce `adultConsent: true`, `mode: "FIXTURE"`, and `min(created + 24h, start + 2h)` expiry.
  2. Remove `confirmedInputCount` and `approvalCounts` from `getSharedView` (`src/domains/occasions/service.ts`) and `src/app/o/[id]/page.tsx`.
  3. Add missing OpenAPI vertical routes (`GET /occasions/:id`, `POST /occasions/:id/freeze`, `POST /occasions/:id/evidence/batch`, `POST /occasions/:id/proposals`, `GET /occasions/:id/proposal/me`, `POST /occasions/:id/proposals/:planId/decision`, `GET /occasions/:id/receipt`) and enforce `expectedRev` + `X-CSRF-Token` on authenticated writes.
  4. Move invite tokens into URL `#fragment` on `/join` (`history.replaceState` after POST redeem).

### Files and contracts
Align `src/domains/{auth,occasions,participants,evidence,planning,consent,receipts}/`, `src/app/api/v1/` routes matching `contracts/openapi.json`, `src/app/new/page.tsx`, `src/app/join/page.tsx`, `src/app/o/[id]/page.tsx`, `tests/integration/vertical.test.ts`, and `tests/e2e/vertical.spec.ts`.
### Implementation order
1. Align `POST /occasions`, `POST /invites/redeem`, `POST /occasions/:id/invites`, `GET /occasions/:id`, `GET/PUT /occasions/:id/me`, and `POST /occasions/:id/freeze` with `expectedRev`, `adultConsent`, `X-CSRF-Token`, and strict `Shared`/`Me` DTOs.
2. Wire `POST /occasions/:id/evidence/batch`, `POST /occasions/:id/solve`, `POST /occasions/:id/proposals`, `GET /occasions/:id/proposal/me`, `POST /occasions/:id/proposals/:planId/decision`, `POST /occasions/:id/sim-receipt`, and `GET /occasions/:id/receipt` using `demo_scenario.json` fixtures.
3. Build minimal functional UI flow (`/` -> `/new` -> `/join` -> `/o/[id]` lobby/me/plans/review/receipt) with persistent `FIXTURE` mode banner and zero private leaks.
### Acceptance
Playwright independent contexts for two+ actors (and six synthetic members in full scenario): create/redeem/submit/freeze/solve/propose/accept all/receipt. Assert `Shared` DTO has zero private values or approval counts, `SIM-` prefix receipt works on refresh via `GET /receipt`, stale rev returns `409`, and `T46` OpenAPI schema check passes for vertical routes. Commit `feat: deliver contract-aligned vertical slice`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
