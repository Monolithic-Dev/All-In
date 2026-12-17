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
### Files and contracts
Create `package.json`, `pnpm-lock.yaml`, `.node-version`, `.gitignore`, `.env.example`, `compose.yaml`, `drizzle.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/healthz/route.ts`, `src/app/readyz/route.ts`, `src/server/config/env.ts`, `src/server/db/client.ts`, `src/server/db/schema/identity.ts`, `src/server/http/{errors,response}.ts`, `src/shared/{money,time,mode}.ts`, `drizzle/0001*`, `scripts/seed-fixture.ts`, `.github/workflows/ci.yml`. Keep domain modules under `src/domains/<domain>/{domain,application,infrastructure,ui}` as needed; route handlers thin; no cross-domain DB access except explicit services. Avoid empty directory scaffolding.
### Implementation order
1. Verify Node 24 LTS patched release and pnpm; pin actual versions, generate lockfile once. Scaffold Next App Router with TS strict and Tailwind; set Node runtime for DB/crypto. Add scripts lint/typecheck/test/build/db:migrate/db:seed:fixture; integration/e2e scripts when tests exist. Configure Vitest with server-only mock only in tests. CI installs frozen deps, uses isolated Postgres service and runs actual gates.
2. Compose Postgres loopback port, named volume, healthcheck. Validate DATABASE_URL, APP_ORIGIN, ALLIN_MODE, ALLOW_PROVIDER_READ, separate 32-byte encryption/HMAC keys, demo controls, APP_TZ. Fail startup on invalid config; reject live by default. Generate secrets locally, never include in example. Create identity tables occasion/member/invite/session per doc06, UUID PK, timestamptz, checks and FK, partial unique host, unique token hashes. Migration on clean DB and repeat no-op. Seed only fixture DB, refuse other mode.
3. Define `MoneyPaise` validated safe nonnegative integer, `parseOffsetInstant`, `toIstDisplay`, `Mode`, `ApiError`, `ok(data,requestId)`, `fail(error,requestId)`. Validate requestId server generated; no raw body logging. Healthz returns 200 minimal status; readyz SELECT 1 with bounded timeout and 503 on failure. Starter page mode banner and accessible navigation; no fake product claims.
### Acceptance matrix
T01 foundation: clean install, migrate, seed, app renders; health 200, readiness 503 when DB stopped then 200 after restart. N08/N09: lint/typecheck/build, unit tests for invalid money, offsetless dates, invalid mode, malformed keys. Verify no env file tracked and no public push. Commands: `node -v; pnpm -v; docker compose config --quiet; docker compose up -d db; pnpm db:migrate; pnpm db:seed:fixture; pnpm dev`; separate terminal `curl -f http://localhost:3000/healthz; curl -f http://localhost:3000/readyz`. Commit `feat: establish private AllIn foundation`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
