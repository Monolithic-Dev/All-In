# Phase 01: Working vertical slice — create to simulated receipt
**Implementation runbook | effort target 4–5h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_01_VERTICAL_SLICE.md.
- Review docs04,06,07,15–21; schema/openapi; original phase. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 01, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 01.01 — Identity and data
**Implementation:** Add remaining minimum tables, scoped DAL, session/invite hash, encrypted private inputs and assignment, Origin+CSRF, actor middleware; only fixture mode.

**Acceptance:** T02–08 baseline.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.02 — Create and join
**Implementation:** POST create, invite issue/redeem, GET shared/me, 2 adult test contexts; fragments removed. Rev and roster cap locked.

**Acceptance:** host and independent member can join via link, no same context impersonation.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.03 — Private input
**Implementation:** Form and GET/PUT me with strict types, converted integer paise, consent, time window and permission; encrypted storage.

**Acceptance:** own constraints only; shared DTO no private fields.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.04 — Minimal evidence
**Implementation:** Register one synthetic candidate complete price/all compulsory fee and capacity, route and slot facts, immutable batch; freeze exact target.

**Acceptance:** never silently use fake live; unknown excluded.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.05 — Minimal solver
**Implementation:** Pure kernel pass/fail/unknown, one complete meal per person, budget upper/time/permission, fixture reference; no proposed assignment from client.

**Acceptance:** known constraints verified; no money leaks.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.06 — Consent
**Implementation:** Proposal server HMAC, exact rev acceptance and unanimous invariant, local receipt unique/idempotent.

**Acceptance:** two contexts accept, one receipt, actual DB transaction.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.07 — Vertical UI
**Implementation:** Simple polished functional create/lobby/form/evidence/plan/review/agreement/receipt pages; source banner, error/empty; no mocked button.

**Acceptance:** Playwright journey, source visible, no provider call.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 01.08 — Test and handoff
**Implementation:** Add real integration checks, capture synthetic screenshots, verify stale mutation, cleanup and failure handling.

**Acceptance:** G1 actual full path, no real transactions.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- src/domains/auth/
- src/domains/occasions/
- src/domains/participants/
- src/domains/evidence/
- src/domains/planning/
- src/domains/consent/
- src/domains/receipts/
- src/app/api/v1/
- src/app/o/[id]/
- tests/e2e/vertical.spec.ts

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm db:migrate; pnpm test; pnpm test:integration; pnpm test:e2e; pnpm build

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
The minimal path still must enforce privacy, hard constraints and consent. Never temporary insecure global memory.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
