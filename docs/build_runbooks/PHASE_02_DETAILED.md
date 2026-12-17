# Phase 02: Identity, lifecycle and adversarial privacy
**Implementation runbook | effort target 4–5h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_02_IDENTITY_AND_PRIVACY.md.
- Review docs06,10,15–18,21. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 02, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 02.01 — Complete scoped endpoints
**Implementation:** Revoke invite, withdrawal, close, logout, patch, reopen; role checks on every path; composite scoped FK.

**Acceptance:** T07/T08/T31.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.02 — Concurrency
**Implementation:** Row locks and race tests invite duplicate, roster cap, edit/accept; transaction error mapping and rollback.

**Acceptance:** T04/T11/T24.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.03 — Encryption audit
**Implementation:** AES GCM AAD context test, key separation, HMAC validation, token hash, no raw privacy fields or provider docs in logs.

**Acceptance:** T12/T13.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.04 — Session and CSRF
**Implementation:** Secure cookie production, exact Origin and auth write header, independent contexts, no unrelated session overwrite, fragment/referrer.

**Acceptance:** T05/T06/T49.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.05 — DTO and UI privacy
**Implementation:** Strict mapper, host only roster count, candidate matrix private; remove old cache, no localStorage; sentinel cap test across host DOM and HTTP.

**Acceptance:** T09/T10/T33.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.06 — Lifecycle
**Implementation:** Lazy expiry deny, scheduled purge under lock, own withdrawal and host close, receipt supersede and app cache clearing.

**Acceptance:** T31/T32.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.07 — Throttle
**Implementation:** Local conservative route rate limits, 429 Retry-After, event budget guard no resets; record limits.

**Acceptance:** T19 and solver cap wired for phase03.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 02.08 — Review
**Implementation:** Threat model and evidence checklist, adversarial cross-role test with distinct contexts; no leakage or high issues.

**Acceptance:** G2; record unresolved lower risk.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- src/server/security/
- src/server/http/
- src/domains/participants/
- src/domains/occasions/
- scripts/purge-expired.ts
- tests/integration/privacy/
- tests/e2e/privacy.spec.ts

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm test:integration; pnpm test:e2e; pnpm lint; pnpm typecheck; pnpm build

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
If shared response reveals constraints/approval counts or auth bypass, stop, fix; do not defer to polish.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
