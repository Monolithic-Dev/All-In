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
### Files and contracts
Extend existing `auth/{application,infrastructure}`, `participants`, `occasions`, `src/server/security/{crypto,csrf,rate-limit,headers}.ts`, `src/server/db/schema/*`, `scripts/purge-expired.ts`, `src/app/o/[id]/privacy/page.tsx`, `tests/integration/security/`. `requireActor(request,occasionId)`, `assertHost(actor)`, `encryptPrivate(payload,aad)`, `decryptPrivate(cipher,aad)`, `hashToken`, `assertOrigin`, `assertCsrf`, `purgeExpired(now)`; no alternate authentication system.
### Tasks
1. Audit every doc07 route against role and object scope. Bootstrap exact Origin and rate cap; authenticated writes CSRF (including PUT), secure cookie HTTPS, localhost exception, no-store/referrer policy, strict content type/body cap. Cross-event 404; missing session 401; host-only 403. Reject actorId/role/status injection. Token entropy cryptographic, hashed at rest, one-use redemption under event lock; revoke/expiry, cap roster; never log link. Rate-limit without storing private values; bounded memory and documented single instance.
2. AES-256-GCM unique random IV, key ID, auth tag, AAD member+occasion+inputVersion; separate HMAC key; reject tamper. Encrypt assignment too. No plaintext private inputs in logs, shared DTO, telemetry, caches or analytics. CSP compatible with Next, test XSS and redirect policy. Host may see enrolled count only; disclose residual inference. No provider data persisted.
3. Implement reopen, patch, withdrawal/delete, close, logout, expiry. Transaction lock and rev check, supersede plan/receipt, purge withdrawn private input/assignments/approval/session; host delete closes event. Expiry synchronous check plus 15min cleanup, cascade event data. Revoke sessions and clear cookies; ensure restart restores fixture state. Test cleanup races and idempotency. Privacy screen explains own data, expiry, deletion, inference and separate research.
### Acceptance
T02/T06/T10/T14/T15: concurrent invite redeem exactly one; wrong actor/role, CSRF, cross-origin, expired token, stale revision, tampered ciphertext, replay, host trying member input, withdrawal and purge, restart. Inspect DB and HTTP responses/logs for plaintext synthetic canary. Verify no critical/high exploitable issue; report dependency audit findings. Commit `security: enforce private group sessions and cleanup`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
