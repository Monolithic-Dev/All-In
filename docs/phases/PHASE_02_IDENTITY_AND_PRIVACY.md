# Phase 02 — Identity And Privacy

**Branch:** `feat/02-private-sessions`
**Prerequisite:** accepted Phase 01 handoff (research lane may run in parallel)

## Original approved brief
# Phase 02 — Identity, persistence, privacy and lifecycle
**Prompt:** Read docs 04,06,07,10. Harden actual phase01 code, not incompatible second auth.
1. Audit every DAL role/occasion query, own-only DTO, no list of private members. Strict Zod, 404 unrelated object, exact Origin/CSRF, session revocation/expiry/cookies.
2. Hashed random invite/session tokens, fragment exchange, cap roster, transactional one use/revoke/expiry. Rate limit, no URL tokens logged.
3. AES-GCM AAD + separate HMAC key; validate keys and tamper rejection. No plaintext analytics, body limits, CSP/referrer/no-store. No provider data storage.
4. Transactional leave/delete/reopen and cascade/private purge, revoke consent, expiry cleanup every 15min plus synchronous checks. Restart synthetic state. Privacy page and inference caveat.
5. Attack tests unrelated IDs, host budget attempts, role injection, replay, CSRF, tamper, expiry/race, log and cache inspection. 
**Gate:** T02,T06,T10,T14,T15 relevant assertions pass, no exposed budget/count/tokens, no unresolved critical/high. Branch feat/02-private-sessions; commit security: enforce private group sessions and cleanup. Report residual inference risk.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_02.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Normative cross-references (Docs 15–24)
Read `docs/General docs/15_IMPLEMENTATION_DECISION_REGISTER.md` (D04, D09, D11, D18), `16_DOMAIN_STATE_AND_TRANSACTION_SPEC.md`, `17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md`, `18_DATABASE_AND_SECURITY_OPERATIONS.md`, and `21_TEST_CASES_AND_RELEASE_EVIDENCE.md`.
- **Host-only vs member authorization (doc16/17):** Enforce `HOST` role check strictly on `POST/DELETE /invites`, `PATCH /occasions/:id`, `freeze`, `reopen`, `repair`, `discovery/*`, `evidence/batch`, `solve`, `proposals`, `sim-receipt`, and `close`. Cross-occasion lookups return `404`; missing auth `401`; non-host `403`.
- **Origin, CSRF & session hygiene (D04, D18, doc17/18):**
  - Reject missing or mismatched `Origin` (exact match to `APP_ORIGIN`) on all writes (note: current `assertSameOrigin` in `src/server/http/auth.ts` returns early when `origin` header is missing — tighten this!).
  - Require `X-CSRF-Token` (HMAC derived from session token + server CSRF key) on all authenticated non-GET requests (`POST`, `PUT`, `PATCH`, `DELETE`, including `DELETE /session`).
  - Reject `POST /occasions` or `POST /invites/redeem` over an active unrelated session cookie unless logged out first (`T49`).
  - Add `64 KiB` JSON / `8 KiB` bootstrap body size limits (`413 TOO_LARGE`), `CSP` (`frame-ancestors 'none'`), `Referrer-Policy: no-referrer`, and `Cache-Control: no-store`.
- **Complete lifecycle & concurrency (doc16/18):**
  - Lock `occasion` row with `SELECT ... FOR UPDATE` inside transactions for all mutations.
  - Implement missing endpoints: `DELETE /occasions/:id/invites/:inviteId`, `PATCH /occasions/:id`, `POST /occasions/:id/reopen`, `DELETE /occasions/:id/me` (member leave/purge), `POST /occasions/:id/close`, `DELETE /session`.
  - Material `PUT /me` or `PATCH /occasions/:id` while frozen resets state to `COLLECTING`, supersedes active plan/receipt, and bumps `rev` (`D09`).
  - Implement synchronous expiry checks (`410 EXPIRED`) + `scripts/purge-expired.ts` (15-min cleanup under occasion lock) + `U14 /o/[id]/privacy` screen with small-group inference caveat.

### Existing codebase audit (`src/` vs specification)
- **Already present:** `src/server/security/{crypto,password,rateLimit}.ts`, `src/server/http/{auth,validation}.ts`, `withdrawMember` & `purgeOccasion` in `src/domains/occasions/service.ts`, `tests/unit/crypto.test.ts`, `tests/integration/privacy.test.ts`.
- **Gaps to fix in Phase 02:**
  1. `assertSameOrigin` in `src/server/http/auth.ts` currently allows missing `Origin` header (`if (!origin || !host) return;`) and lacks `X-CSRF-Token` verification.
  2. `src/domains/occasions/service.ts` lacks `SELECT ... FOR UPDATE` row-level locking on `occasion`, lacks `inputVersion` in AES-GCM AAD (`occasionId:memberId:inputVersion:domainType`), and allows non-hosts to hit `evidence` and `solve` routes.
  3. Missing `revokeInvite`, `patchOccasion`, `reopenOccasion`, `closeOccasion`, `logoutSession`, `scripts/purge-expired.ts`, `Retry-After` header on `429`, `413` body cap, and `T49` unrelated-session bootstrap rejection.
  4. Missing `/o/[id]/privacy` (`U14`) page explaining inference caveats, auto-expiry, and withdraw/close.

### Files and contracts
Harden `src/server/security/{crypto,csrf,rateLimit,headers}.ts`, `src/server/http/{auth,validation,response}.ts`, `src/domains/{auth,participants,occasions}/`, `src/app/api/v1/`, `scripts/purge-expired.ts`, `src/app/o/[id]/privacy/page.tsx`, `src/app/o/[id]/closed/page.tsx`, `tests/integration/privacy.test.ts`, and `tests/e2e/privacy.spec.ts`.
### Tasks
1. Tighten `assertSameOrigin` (no missing-origin bypass on writes), add `X-CSRF-Token` derivation & verification, add `413` body limit, `429` `Retry-After`, and `T49` session conflict rejection.
2. Add `SELECT ... FOR UPDATE` transaction helper in `src/domains/occasions/service.ts`, include `domainType` + `inputVersion` in AES-GCM AAD, enforce `HOST` role on all host routes, and implement `revokeInvite`, `patchOccasion`, `reopenOccasion`, `closeOccasion`, and `DELETE /session`.
3. Implement synchronous expiry (`410`) + `scripts/purge-expired.ts` (cascade purge under occasion lock), `U14 /o/[id]/privacy`, and `U13 /o/[id]/closed`.
4. Add full adversarial tests covering `T02`, `T04–T13`, `T19`, `T31–T33`, `T49` (concurrent invite race, IDOR, CSRF/Origin, tampered ciphertext, sentinel budget leak scan, withdrawal/purge, storage/DOM check).
### Acceptance
All of `T02`, `T04–T13`, `T19`, `T31–T33`, `T49` pass against real Postgres and isolated Playwright contexts; zero exposed budgets, approval counts, or tokens in DOM/HTTP/logs; residual small-group inference risk documented on `/o/[id]/privacy`. Commit `security: enforce private group sessions and cleanup`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
