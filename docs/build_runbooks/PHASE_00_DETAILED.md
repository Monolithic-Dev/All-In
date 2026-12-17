# Phase 00: Foundation and reproducible development
**Implementation runbook | effort target 2–3h | not yet executed**

## Entry conditions
- Read ../AGENT_BUILD_INSTRUCTIONS.md, ../00_START_HERE.md and ../phases/PHASE_00_FOUNDATION.md.
- Review docs05,06,13,15,18,22; contracts. Read current repo, previous accepted handoff and actual tests; do not recreate an existing project.
- Work on one private branch from reviewed baseline. No public push or actual provider writes.
- For phase 00, document the actual baseline, command availability and deviations before editing.

## Tasks in dependency order
### 00.01 — Repo inventory
**Implementation:** Read AGENTS, git status, current paths/settings/test scripts; reuse existing project; record baseline commit and package versions.

**Acceptance:** inventory in handoff; no unrelated changes.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.02 — Scaffold
**Implementation:** If no app exists, scaffold Next.js App Router TypeScript with src/ and accessible base styles; pnpm workspace only if useful; Node runtime. Pin patched dependencies using actual package docs and audit.

**Acceptance:** pnpm-lock.yaml tracked; no floating dependency setup.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.03 — Configuration
**Implementation:** Implement server-only validated env, blank .env.example, generated local secrets, Docker Compose Postgres localhost, separate test DB; gitignore env and traces.

**Acceptance:** missing/invalid secrets fail startup; no secrets in diff.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.04 — Domain skeleton
**Implementation:** Create src/domains/{auth,occasions,participants,evidence,planning,consent,receipts}, src/server/{db,http,security}, src/adapters, src/shared; dependency rule: pure planning cannot import server.

**Acceptance:** typecheck and lint; no unsupported provider endpoint.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.05 — Database
**Implementation:** Drizzle config, migration identity/occasion schema first; adapt reference SQL and use PG transactions. Add seeded fixture registry but no real data.

**Acceptance:** fresh migrate and repeat status; test connectivity.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.06 — HTTP baseline
**Implementation:** Create root healthz/readyz and safe error mapper, request id/no-store headers, strict input schema utility.

**Acceptance:** 200 health, readiness false when DB down; no stack.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.07 — CI/tooling
**Implementation:** Create pnpm lint,typecheck,test,test:integration,test:e2e,build scripts; CI PostgreSQL fixture service and secret scan; capture actual commands.

**Acceptance:** fresh clone setup and basic test.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

### 00.08 — Exit
**Implementation:** Update README actual setup, architecture note and phase handoff, commit.

**Acceptance:** T42,T47 basic; G0.

**Evidence:** record changed path(s), actual command/test ID and output/exit status. Do not tick until verified.

## Expected changed or new files (adapt existing equivalent paths)
- package.json
- pnpm-lock.yaml
- compose.yaml
- .env.example
- drizzle/
- src/server/db/
- src/app/healthz/route.ts
- src/app/readyz/route.ts
- .github/workflows/ci.yml
- README.md

## Verification commands
These are proposed script names; implement and verify them in current repository, adapt if existing equivalents. Never claim execution from this runbook.

    pnpm install --frozen-lockfile; pnpm db:migrate; pnpm lint; pnpm typecheck; pnpm test; pnpm build

Run targeted tests first, then full impacted regression. Record actual tool versions, environment, test fixture labels and measured metrics. Check exact contract drift, security and clean git diff. 

## Gate and handoff
No scaffold with fake service success. If DB unavailable report and fix before progression.
- Use ../engineering_templates/PHASE_HANDOFF_TEMPLATE.md; fill each task result and relevant T-IDs, failures/skips, remaining issue/owner.
- Include commit hash and output evidence from actual runs. Review with teammate. Stop for review before next phase; do not proceed on unaccepted critical issues.
