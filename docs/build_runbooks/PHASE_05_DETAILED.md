# Phase 05: Premium responsive UX and product quality
**Implementation runbook | effort target 5–6h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_05_UX_AND_QUALITY.md.
- Review docs09,17,20,21; original phase. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 05, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 05.01 — Design system
**Implementation:** Implement color/type/spacing/motion tokens, original wordmark, accessible inputs/buttons/dialog and mode badges; self-host assets.

**Acceptance:** contrast checked, no excessive text or copied app.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.02 — Host wireflow
**Implementation:** Complete U01–03,U06–08 with actual forms/errors and typed API; evidence and candidate cards, generic statuses.

**Acceptance:** no mock actions.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.03 — Member wireflow
**Implementation:** U04–05,U09–10 private join/form/review and exact consent; cost/time breakdown and own decision; decline easy.

**Acceptance:** two different contexts DOM proof.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.04 — Repair/receipt
**Implementation:** U11–14 stale banner, new review/accept, simulated only receipt/read recovery, privacy and close.

**Acceptance:** T34/T44.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.05 — Client integrity
**Implementation:** Revision refresh, visible polling, stale cache invalidation, disabled buttons with explanation, error mapping, 429 and offline.

**Acceptance:** no late stale approval.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.06 — Accessibility
**Implementation:** Keyboard/focus/labels/aria live, zoom 200%, reduced motion, 360/390/768/1440; axe and manual.

**Acceptance:** T40 evidence.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.07 — Visual QA
**Implementation:** Capture every route synthetic review at mobile/desktop; fix clipping, weird empty/loading, privacy.

**Acceptance:** T48 labels and screenshot index.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 05.08 — Exit
**Implementation:** Review whole workflow with B; prioritize polish only after reliable end-to-end.

**Acceptance:** G5.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- src/app/
- src/components/
- src/shared/ui/
- src/shared/api/
- src/styles/
- tests/e2e/
- artifacts/synthetic-ui/

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm lint; pnpm typecheck; pnpm test:e2e; pnpm build

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
Do not add real checkout, false count, fake loading, unnecessary dashboard or LLM chatbot.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
