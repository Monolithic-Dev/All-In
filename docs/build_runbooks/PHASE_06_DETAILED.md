# Phase 06: Evidence, commercial case and release prep
**Implementation runbook | effort target 4–5h plus fieldwork | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_06_RESEARCH_AND_RELEASE_PREP.md.
- Review docs02,03,11–14,22,23; templates. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 06, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 06.01 — Consent and sampling
**Implementation:** Confirm text/retention/adults, distribute unbiased survey and interview separate; no identifying data.

**Acceptance:** actual n or pending.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.02 — Problem discovery
**Implementation:** Record most recent outing behavioral evidence, negative/counterexamples, campus permission verify separately, restaurant quote/capacity challenge.

**Acceptance:** raw private research restricted; no fabricated findings.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.03 — Solution validation
**Implementation:** Counterbalanced paired synthetic baseline vs product, task outcome/time/hard violations, trust comprehension and abandonment.

**Acceptance:** consent and methods, actual results only.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.04 — Analysis
**Implementation:** Missing responses, descriptive n/N, median/IQR, codebook and two-coder review if possible; report limits.

**Acceptance:** no population claim.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.05 — Business model
**Implementation:** Replace scenario inputs only with supported data, low/base/high, incremental vs cannibalized contribution, support/ops cost.

**Acceptance:** arithmetic and assumptions checked.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.06 — Deployment
**Implementation:** Private local build or separately approved HTTPS preview, config and migration readiness, test fallback.

**Acceptance:** no public deployment or secrets.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.07 — Submission planning
**Implementation:** Confirm official portal rubric/deadline/format, draft deck and script with verified claims, note MCP mode.

**Acceptance:** no implied winning guarantee.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 06.08 — Exit
**Implementation:** Evidence register updated with source/date/status, blockers explicit; product metrics from actual test runs.

**Acceptance:** G6.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- research/consent.md
- research/analysis.md
- research/inputs/ (private)
- docs/COMMERCIAL_MODEL_ACTUALS.md
- docs/RELEASE_CANDIDATE.md
- docs/DEMO_SCRIPT.md

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm test; pnpm build; python verification/economics.py (reference only); inspect source/evidence

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
If primary research or MCP access unavailable, report missing evidence and adjust pitch; never fabricate.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
