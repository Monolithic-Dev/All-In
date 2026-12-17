# Phase 07: Independent regression and competition submission readiness
**Implementation runbook | effort target 3–4h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_07_FINAL_REGRESSION_AND_SUBMISSION.md.
- Review docs10–14,21–23; all handoffs. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 07, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 07.01 — Fresh checkout
**Implementation:** Team member B starts clean private branch/build and separate DB, run exact README; no hidden setup.

**Acceptance:** T47.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.02 — Full regression
**Implementation:** Run 50-case mapped test catalogue or explicitly mark blocked; concurrency, privacy, stale/unknown, idempotency and route errors.

**Acceptance:** zero critical/high safety/privacy/integrity bugs.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.03 — Demo rehearsal
**Implementation:** Six real browser contexts synthetic A -> changed price -> B -> new approvals -> simulation, retry and no plan.

**Acceptance:** T34/T44/T48.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.04 — Failure rehearsal
**Implementation:** Stop DB, disable MCP, restart pending solve, event expiry and purge, no silent live fallback.

**Acceptance:** T32/T37/T39/T42/T43.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.05 — Final UI review
**Implementation:** Review every synthetic screenshot, readability, contrast, mobile, correct copy.

**Acceptance:** no clipped action or private values.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.06 — Evidence bundle
**Implementation:** Record commit/version/tests, actual research status, scenarios, source links, live blockers, risks and next steps.

**Acceptance:** readable evidence index.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.07 — Submission assets
**Implementation:** Produce final deck/report/video to verified rules; source labels, no real booking or made-up results, share private links correct permissions.

**Acceptance:** teammate confirms.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 07.08 — Archive and stop
**Implementation:** Tag private release candidate, verify artifact opens, remove actual private data per retention, sign handoff, user submits.

**Acceptance:** G7; no auto submit/publish.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- docs/FINAL_REGRESSION.md
- docs/SUBMISSION_CHECKLIST.md
- artifacts/synthetic-demo/
- engineering_templates/ filled release record
- private release tag

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm install --frozen-lockfile; pnpm db:migrate; pnpm lint; pnpm typecheck; pnpm test; pnpm test:integration; pnpm test:e2e; pnpm build

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
If any P0 issue remains, fix/retest or candidly limit demo. Do not claim finished/production-ready.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
