# Phase 04: Evidence adapter and verified MCP boundary
**Implementation runbook | effort target 4–5h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_04_MCP_AND_EVIDENCE.md.
- Review docs07,14,15,19,21; official source register. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 04, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 04.01 — Contract inventory
**Implementation:** Recheck approved official docs, SDK patched version and transport; list evidence status, actual auth access if granted; no guess.

**Acceptance:** record dated sources and blockers.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.02 — Adapter contract
**Implementation:** Implement fixture normalized search/details/slots, scope handles expiry and selected date; explicit user actions.

**Acceptance:** no real menu price guarantee or capacity from inventory.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.03 — Local protocol stub
**Implementation:** Local SDK MCP server exposing three documented read names and synthetic schemas; init/list and explicit call harness; label fixture.

**Acceptance:** T35; never claim authenticated provider schema.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.04 — Safety gate
**Implementation:** Allowlist exact names, reject discovered writes and unrecognized keys, isError and bounded parsing, mode immutable, no raw provider persistence.

**Acceptance:** T36/T38/T39.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.05 — Error behavior
**Implementation:** 429 Retry-After, 401 reauth, 403 disable, one bounded read retry and abort, no silent fallback.

**Acceptance:** T37.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.06 — Optional real read
**Implementation:** Only after documented authorization/redirect; host-only OAuth, tools/list actual schema, one explicit query/details/date; disconnect; no provider data to group.

**Acceptance:** safe redacted presence/status; if not authorized mark blocked.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.07 — Evidence UX
**Implementation:** Dated source labels and limitations; missing/expired unknown, menu image not quote, zero not missing; immutable batch.

**Acceptance:** review source label in every screen.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 04.08 — Exit
**Implementation:** Repeat canonical fixture offline and stub, document what is and is not actual MCP.

**Acceptance:** G4.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- src/adapters/dineout/
- src/adapters/mcp-stub/
- src/domains/evidence/
- tests/adapter/
- docs/MCP_RUNTIME_EVIDENCE.md

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm test; pnpm test:integration; pnpm test:e2e; pnpm test:mcp-stub (define actual script)

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
A lack of authorised access is not permission to scrape or invent tools. Fixture lane works regardless.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
