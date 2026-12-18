# Phase 00 — Foundation

**Branch:** `feat/00-foundation`
**Prerequisite:** approved design baseline

## Original approved brief
# Phase 00 — Foundation and engineering baseline
**Prompt:** Act as staff full-stack engineer. Read docs 04–07,10–11,13 and README. Inspect cwd, AGENTS.md, Git state, existing files and Node versions. If starting empty, initialise private repo; if existing, reuse compatible code and report conflicts. No overwrite uncommitted work. Implement, not just describe.
1. Set up Next App Router TypeScript strict, patched Node 24 LTS and pnpm. Verify install, exact versions/lock, ESLint, typecheck, formatting. Original basic tokens doc09, accessible root.
2. Docker Compose PostgreSQL loopback, healthcheck, Drizzle schema/migrations initial identity/event/invite/session (06), synthetic seed only, isolated test DB. .env.example placeholders, validated server env; random secrets outside Git.
3. Domain/server/shared folders, server-only boundary, money/time/mode validation, error envelope, request ID without body logs. /healthz and /readyz. Private CI lint/test/build scripts.
4. Add progress log, ADR, run commands and frozen docs. Branch feat/00-foundation. Report missing git identity/permissions; no public push.
5. Smoke clean setup: pnpm install --frozen-lockfile, compose, migrate, local page + health checks; capture actual results.
**Outputs:** app, compose, migrations, package/lock, env example, CI, docs, validation tests.
**Gate:** DB ready, build passes, starter renders, fixture default/provider disabled, no secrets. T01 foundation/N08/N09 partial. Commit feat: establish private AllIn foundation. Stop if DB/toolchain unavailable, remedy instead of fake success.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_00.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Normative cross-references (Docs 15–24 & Contracts)
Read `docs/General docs/15_IMPLEMENTATION_DECISION_REGISTER.md` (D01, D16, D20), `17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md`, `18_DATABASE_AND_SECURITY_OPERATIONS.md`, `22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md`, and `docs/contracts/schema_reference.sql`.
- **Key separation & env validation (doc18/22):** Require `DATABASE_URL`, `APP_ORIGIN` (exact origin, never `*`), `APP_MODE` (`FIXTURE` default; `STAGING`/`LIVE` blocked unless explicitly authorized), separate 32-byte keys (`APP_ENCRYPTION_KEY`, `APP_HMAC_KEY`, `ALLIN_CSRF_KEY` or HMAC-derived per-session CSRF key per doc17), `APP_KEY_ID`, `ALLOW_PROVIDER_READ=false`, `ENABLE_FIXTURE_DEMO_CONTROLS=false`, `APP_TZ=Asia/Kolkata`. Startup fails closed on missing/invalid keys.
- **PostgreSQL operational constraints (doc18 & `schema_reference.sql`):** Bounded connection pool (`5` local, `10` demo), lock timeout `2s`, statement timeout `5s`, `CHECK` constraints (`target_size BETWEEN 2 AND 12`, `expires_at <= created_at + interval '24 hours'`), partial unique indexes (`member_one_active_host`, `plan_one_active`), and `DEFERRABLE INITIALLY DEFERRED` FKs for `occasion.batch_id` and `occasion.current_plan_id`.
- **HTTP response envelope & headers (doc17):** `{ data, requestId }` on success and `{ error: { code, message }, requestId }` on errors; `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Request-Id`, and body byte limit checks (`64 KiB` JSON / `8 KiB` bootstrap).

### Existing codebase audit (`src/` vs specification)
- **Already present (keep/reuse):** Next.js 15 App Router + TypeScript strict (`package.json`, `pnpm-lock.yaml`, `tsconfig.json`), `compose.yaml` (`postgres:5434` & `postgres-test:5433`), `drizzle/` migrations (`0000`, `0001`), `src/server/env.ts`, `src/server/db/index.ts`, `src/server/db/schema.ts`, `src/app/healthz/route.ts`, `src/app/readyz/route.ts`, `.github/workflows/ci.yml`, `tests/unit/env.test.ts`, `tests/unit/health.test.ts`, `tests/integration/db.test.ts`.
- **Gaps to fix/add in Phase 00:**
  1. Add `APP_ORIGIN`, `ALLIN_CSRF_KEY`, `ALLOW_PROVIDER_READ`, `ENABLE_FIXTURE_DEMO_CONTROLS`, and `APP_TZ` validation to `src/server/env.ts`, plus `5s` statement / `2s` lock timeout in `src/server/db/index.ts`.
  2. Add missing partial unique indexes (`member_one_active_host`, `plan_one_active`), `CHECK` constraints, and deferrable FKs from `contracts/schema_reference.sql` via a new Drizzle migration (`0002*`).
  3. Align `src/server/http/response.ts` to the `{ data, requestId }` envelope and `src/shared/{money,time,mode}.ts` helpers (`MoneyPaise`, `parseOffsetInstant`, `toIstDisplay`).
  4. Add `scripts/seed-fixture.ts` (and `db:seed:fixture` script in `package.json`) loading `docs/templates/demo_scenario.json` strictly when `APP_MODE=FIXTURE`.

### Files and contracts
Reuse/update `package.json`, `compose.yaml`, `.env.example`, `drizzle.config.ts`, `src/server/env.ts`, `src/server/db/{index,schema}.ts`, `src/server/http/{response,validation}.ts`, `src/shared/{money,time,mode}.ts`, `src/app/{healthz,readyz}/route.ts`, `drizzle/0002*`, `scripts/seed-fixture.ts`, `.github/workflows/ci.yml`.
### Implementation order
1. Verify Node 24 LTS / pnpm, `pnpm install --frozen-lockfile`, and PostgreSQL containers (`postgres` + `postgres-test`).
2. Reconcile `src/server/env.ts`, `src/server/db/index.ts`, and `src/shared/{money,time,mode}.ts` with doc17/18/22.
3. Add migration `0002*` bringing `src/server/db/schema.ts` in sync with `contracts/schema_reference.sql` partial unique indexes, `CHECK` constraints, and deferrable FKs.
4. Standardize HTTP response envelope `{ data, requestId }`, `no-store`/`Referrer-Policy` headers, and `scripts/seed-fixture.ts`.
### Acceptance matrix
T01 foundation, T42 readiness, T47 clean setup: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm db:migrate`, `pnpm build`, `/healthz` returns 200, `/readyz` returns 503 when DB is down and 200 when DB is up. Commit `feat: align AllIn foundation with contracts`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
