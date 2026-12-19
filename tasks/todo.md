# PR-Sliced Implementation Todo: AllIn 2.0 (Phases 00–08)

> **Rules:** Every PR slice is `<= ~400` changed lines, single-purpose, includes its own tests, and must pass `pnpm lint`, `pnpm typecheck`, relevant tests, and `pnpm build` before merging to `main`.

---

## Phase 00: Foundation & Contract Alignment

### PR 00.1 — Branch: `feat/00-foundation` *(active)* | Size: `S` (`~140` lines)
**PR Title:** `feat(foundation): enforce server env contract and DB timeouts`
**Description:** Align `src/server/env.ts`, `.env.example`, and `src/server/db/index.ts` with docs 17, 18, and 22 so startup fails closed on missing/invalid secrets and Postgres connections enforce bounded pool/lock/statement timeouts.
**Acceptance criteria:**
- [x] `src/server/env.ts` validates `APP_ORIGIN`, `ALLIN_CSRF_KEY` (64 hex chars), `ALLOW_PROVIDER_READ` (default `false`), `ENABLE_FIXTURE_DEMO_CONTROLS` (default `false`), and `APP_TZ` (`Asia/Kolkata`), rejecting `LIVE` unless authorized.
- [x] `.env.example` contains placeholder values (zero real secrets) for all required env variables.
- [x] `src/server/db/index.ts` sets bounded pool (`max: 5` dev / `10` demo), `2s` lock timeout, and `5s` statement timeout.
**Verification:**
- [x] `pnpm test` (`tests/unit/env.test.ts` 9/9, `tests/unit/dbConfig.test.ts` 3/3, all 6 unit files 20/20 pass)
- [ ] `pnpm test:integration -- tests/integration/db.test.ts` *(blocked locally: Docker Desktop unable to start & Supabase host unreachable)*
- [x] `pnpm typecheck && pnpm lint && pnpm build`
**Dependencies:** None
**Files likely touched:** `src/server/env.ts`, `.env.example`, `src/server/db/index.ts`, `tests/unit/env.test.ts`, `tests/integration/db.test.ts`

### PR 00.2 — Branch: `feat/00-schema-constraints` | Size: `M` (`~200` lines + Drizzle meta)
**PR Title:** `feat(db): align Drizzle schema and migration with schema_reference.sql`
**Description:** Add `CHECK` constraints (`target_size BETWEEN 2 AND 12`, `expires_at <= created_at + interval '24 hours'`), partial unique indexes (`member_one_active_host`, `plan_one_active`), and `DEFERRABLE INITIALLY DEFERRED` FKs for `occasion.batch_id` and `occasion.current_plan_id`.
**Acceptance criteria:**
- [x] `src/server/db/schema.ts` and `drizzle/0002_cheerful_ben_urich.sql` enforce partial unique host/active-plan indexes and check bounds.
- [x] `occasion.batch_id` and `occasion.current_plan_id` use deferrable scoped FKs matching `docs/contracts/schema_reference.sql`.
- [ ] `pnpm db:migrate` applies cleanly on empty and existing test DBs, and integration tests verify constraints reject invalid rows. *(schema & SQL migration generated; live Postgres run pending DB connectivity)*
**Verification:**
- [ ] `pnpm db:migrate` *(pending local/Docker Postgres)*
- [ ] `pnpm test:integration -- tests/integration/db.test.ts` *(pending local/Docker Postgres)*
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (`schemaContract.test.ts` 5/5, all 7 unit files 25/25 pass)
**Dependencies:** PR 00.1
**Files likely touched:** `src/server/db/schema.ts`, `drizzle/0002_*.sql`, `drizzle/meta/*`, `tests/integration/db.test.ts`

### PR 00.3 — Branch: `feat/00-http-money-time` | Size: `M` (`~280` lines)
**PR Title:** `feat(shared): standardize HTTP envelope, headers, MoneyPaise, and IST time helpers`
**Description:** Update `src/server/http/response.ts` and add `src/shared/{money,time,mode}.ts` so all JSON responses follow `{ data, requestId }` / `{ error: { code, message }, requestId }`, enforce security headers, parse INR strings to integer paise cleanly, and validate UTC/IST minutes.
**Acceptance criteria:**
- [x] `okResponse` returns `{ data, requestId }` and `errorResponse` returns `{ error: { code, message }, requestId }`, with `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Request-Id`.
- [x] `src/shared/money.ts` converts decimal INR strings to integer paise (`0..1000000`) without `parseFloat` precision bugs.
- [x] `src/shared/time.ts` rejects offsetless ISO timestamps, normalizes to UTC epoch minutes, and formats `Asia/Kolkata` (`IST`).
**Verification:**
- [x] `pnpm test` (`httpResponse.test.ts` 3/3, `moneyTime.test.ts` 6/6, all 9 unit files 34/34 pass)
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** None (can merge independently after PR 00.1)
**Files likely touched:** `src/server/http/response.ts`, `src/shared/{money,time,mode}.ts`, `tests/unit/moneyTime.test.ts`

### PR 00.4 — Branch: `feat/00-fixture-seed-cli` | Size: `S` (`~180` lines)
**PR Title:** `feat(scripts): add fixture-gated seed CLI and health/readyz unit checks`
**Description:** Create `scripts/seed-fixture.ts` (`pnpm db:seed:fixture`) using `docs/templates/demo_scenario.json` strictly when `APP_MODE=FIXTURE`, and verify `/healthz` and `/readyz` behavior (`T42`).
**Acceptance criteria:**
- [x] `scripts/seed-fixture.ts` refuses execution if `APP_MODE !== "FIXTURE"` and builds deterministic canonical synthetic scenario seed rows.
- [x] `/healthz` returns `200` without secrets; `/readyz` returns `503` when DB check fails/times out and `200` when DB is reachable.
**Verification:**
- [x] `pnpm test` (`seedFixture.test.ts` 4/4, `health.test.ts` 3/3, all 10 unit files 40/40 pass)
- [ ] `pnpm db:seed:fixture` (`pnpm tsx scripts/seed-fixture.ts`) *(pending live PostgreSQL connectivity)*
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 00.1, PR 00.2, PR 00.3
**Files likely touched:** `scripts/seed-fixture.ts`, `package.json`, `src/app/{healthz,readyz}/route.ts`, `tests/unit/health.test.ts`

### Checkpoint 0: Phase 00 Complete
- [ ] `docker compose up -d postgres postgres-test` healthy
- [ ] `pnpm db:migrate && pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build` pass
- [ ] Phase 00 handoff recorded before Phase 01

---

## Phase 01: Contract-Aligned Vertical Slice

### PR 01.1 — Branch: `feat/01-bootstrap-shared-dto` | Size: `M` (`~300` lines)
**PR Title:** `feat(occasions): align create/redeem bootstrap and zero-leak Shared DTO`
**Description:** Align `POST /api/v1/occasions`, `POST /api/v1/invites/redeem`, and `GET /api/v1/occasions/:id` with `openapi.json`, remove unauthenticated `GET /occasions` listing, and strip `confirmedInputCount` & `approvalCounts` from `Shared` DTO.
**Acceptance criteria:**
- [x] `POST /occasions` enforces `adultConsent: true`, `approvedContext: true`, `mode: "FIXTURE"`, sets `expiresAt = min(created + 24h, start + 2h)`, and returns `{ data: { occasionId, memberId, rev, csrf }, requestId }`.
- [x] `GET /occasions/:id` returns strictly the allowlisted `Shared` DTO (zero `budgetPaise`, `confirmedInputCount`, or `approvalCounts`).
- [x] Unauthenticated `GET /occasions` list endpoint is removed (`T07`, `I04`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/vertical.test.ts`
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** Checkpoint 0
**Files likely touched:** `src/app/api/v1/occasions/route.ts`, `src/app/api/v1/occasions/[id]/route.ts`, `src/app/api/v1/invites/redeem/route.ts`, `src/domains/occasions/service.ts`, `tests/integration/vertical.test.ts`

### PR 01.2 — Branch: `feat/01-private-input-freeze` | Size: `M` (`~320` lines)
**PR Title:** `feat(participants): add full SaveInput schema, expectedRev, and host roster freeze`
**Description:** Upgrade `GET/PUT /api/v1/occasions/:id/me` with `expectedRev` and full private input fields, and add `POST /api/v1/occasions/:id/freeze` (`T14`, `T15`).
**Acceptance criteria:**
- [x] `PUT /occasions/:id/me` validates `expectedRev` and `SaveInput` (`acceptedMealTypes`, `restrictions`, `preferredTags`, `returnBy`, `outboundUpperMin`, `returnUpperMin`, `transportUpperPaise`, `permitted`, `confirmed: true`).
- [x] `POST /occasions/:id/freeze` requires `HOST` role, `expectedRev`, active count `=== targetSize`, and all confirmed inputs before setting `READY_TO_PLAN` (generic error otherwise).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/vertical.test.ts`
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 01.1
**Files likely touched:** `src/app/api/v1/occasions/[id]/me/route.ts`, `src/app/api/v1/occasions/[id]/freeze/route.ts`, `src/domains/occasions/service.ts`, `tests/integration/vertical.test.ts`

### PR 01.3 — Branch: `feat/01-vertical-solve-propose` | Size: `M` (`~360` lines)
**PR Title:** `feat(planning): decouple solve candidates from explicit proposal creation`
**Description:** Add `POST /evidence/batch`, keep `POST /solve` returning `<= 3` redacted candidate handles without auto-proposing, and add explicit `POST /proposals` + `GET /proposal/me`.
**Acceptance criteria:**
- [x] `POST /evidence/batch` creates an immutable fixture batch; `POST /solve` returns opaque candidate handles (`<= 3`).
- [x] `POST /proposals` creates `plan` + `HMAC-SHA256` + encrypted per-member `assignment`; `GET /proposal/me` returns only actor's own meal breakdown (`null` if none).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/vertical.test.ts`
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 01.2
**Files likely touched:** `src/app/api/v1/occasions/[id]/evidence/batch/route.ts`, `src/app/api/v1/occasions/[id]/solve/route.ts`, `src/app/api/v1/occasions/[id]/proposals/route.ts`, `src/app/api/v1/occasions/[id]/proposal/me/route.ts`, `src/domains/occasions/service.ts`, `tests/integration/vertical.test.ts`

### PR 01.4 — Branch: `feat/01-decision-receipt-routes` | Size: `M` (`~280` lines)
**PR Title:** `feat(consent): wire version-bound decision and refresh-safe simulated receipt routes`
**Description:** Wire `POST /proposals/:planId/decision`, `POST /sim-receipt`, and `GET /receipt` matching `openapi.json` (`SIM-` prefix, idempotency, unanimity -> `READY_SIM`).
**Acceptance criteria:**
- [x] `POST /proposals/:planId/decision` enforces `expectedRev` and updates `state` to `READY_SIM` only on 100% active acceptance.
- [x] `POST /sim-receipt` issues idempotent `SIM-...` receipt only when `READY_SIM`; `GET /receipt` returns safe receipt after refresh (`D05`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/vertical.test.ts`
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 01.3
**Files likely touched:** `src/app/api/v1/occasions/[id]/proposals/[planId]/decision/route.ts`, `src/app/api/v1/occasions/[id]/sim-receipt/route.ts`, `src/app/api/v1/occasions/[id]/receipt/route.ts`, `src/domains/occasions/service.ts`, `tests/integration/vertical.test.ts`

### PR 01.5 — Branch: `feat/01-vertical-ui-e2e` | Size: `M` (`~360` lines)
**PR Title:** `feat(ui): wire zero-login vertical slice flow and 2-context Playwright smoke`
**Description:** Wire minimal `/`, `/new`, fragment-clearing `/join`, and updated `/o/[id]` (without `confirmedInputCount`/`approvalCounts`), plus Playwright 2-context E2E smoke.
**Acceptance criteria:**
- [x] `/` opens `/new` or `/join` with zero login wall; `/join` extracts `#token` fragment and erases it via `history.replaceState`.
- [ ] Playwright 2-context test completes create -> invite -> private input -> freeze -> solve -> propose -> accept -> `SIM-` receipt cleanly.
**Verification:**
- [ ] `pnpm test:e2e -- tests/e2e/vertical.spec.ts`
- [x] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 01.4
**Files likely touched:** `src/app/{page,new,join}/page.tsx`, `src/app/o/[id]/page.tsx`, `tests/e2e/vertical.spec.ts`

### Checkpoint 1: Phase 01 Complete
- [ ] 2-context Playwright vertical slice passes against real Postgres
- [ ] `Shared` DTO has zero private budgets, submission counts, or vote counts
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` pass

---

## Phase 02: Identity, CSRF, Concurrency & Lifecycle Hardening

### PR 02.1 — Branch: `security/02-origin-csrf-limits` | Size: `M` (`~320` lines)
**PR Title:** `security(http): enforce strict Origin, per-session X-CSRF-Token, body caps, and 429 Retry-After`
**Description:** Tighten `Origin` verification (deny missing `Origin` on writes), add per-session `X-CSRF-Token` validation across all authenticated mutations, enforce `64 KiB`/`8 KiB` body caps (`413`), `Retry-After` on `429`, and reject bootstrap over unrelated active sessions (`T05`, `T19`, `T49`).
**Acceptance criteria:**
- [x] Missing or foreign `Origin`, or missing/invalid `X-CSRF-Token`, returns `403` with zero state changes.
- [x] Oversized JSON returns `413`; rate-limited requests return `429` with `Retry-After`; active unrelated session blocks new bootstrap (`409`, `T49`).
**Verification:**
- [x] `pnpm test -- tests/unit/securityHeaders.test.ts`
- [ ] `pnpm test:integration -- tests/integration/privacy.test.ts`
**Dependencies:** Checkpoint 1
**Files likely touched:** `src/server/http/{auth,validation}.ts`, `src/server/security/{csrf,rateLimit}.ts`, `tests/unit/securityHeaders.test.ts`, `tests/integration/privacy.test.ts`

### PR 02.2 — Branch: `security/02-row-locks-rbac-aad` | Size: `M` (`~340` lines)
**PR Title:** `security(domain): add SELECT FOR UPDATE locks, HOST RBAC, and versioned AAD`
**Description:** Serialize mutations under `occasion` row lock, enforce `HOST` role on host-only endpoints (`403`), return `404` for cross-occasion access, and include `domainType` + `inputVersion` in AES-256-GCM AAD (`T04`, `T07`, `T08`, `T11`, `T12`).
**Acceptance criteria:**
- [ ] Concurrent invite redemptions (`T04`) and roster joins (`T11`) serialize cleanly (`active <= targetSize`).
- [ ] Non-host callers on host endpoints get `403`; unrelated occasions get `404`; AAD/tag tampering fails decryption (`T12`).
**Verification:**
- [ ] `pnpm test -- tests/unit/crypto.test.ts`
- [ ] `pnpm test:integration -- tests/integration/privacy.test.ts`
**Dependencies:** PR 02.1
**Files likely touched:** `src/domains/occasions/service.ts`, `src/server/security/crypto.ts`, `tests/unit/crypto.test.ts`, `tests/integration/privacy.test.ts`

### PR 02.3 — Branch: `feat/02-lifecycle-endpoints` | Size: `M` (`~350` lines)
**PR Title:** `feat(lifecycle): add invite revoke, patch, reopen, withdraw, close, and session logout`
**Description:** Implement `DELETE /occasions/:id/invites/:inviteId`, `PATCH /occasions/:id`, `POST /occasions/:id/reopen`, `DELETE /occasions/:id/me`, `POST /occasions/:id/close`, and `DELETE /session` with frozen-edit reset (`D09`, `T31`).
**Acceptance criteria:**
- [ ] Material edits while frozen reset state to `COLLECTING`, supersede active plan/receipt, and bump `rev` (`D09`).
- [ ] `DELETE /me` removes private input/assignments/approvals and revokes cookie; `DELETE /session` logs out cleanly (`T31`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 02.2
**Files likely touched:** `src/app/api/v1/occasions/[id]/invites/[inviteId]/route.ts`, `src/app/api/v1/occasions/[id]/{reopen,close}/route.ts`, `src/app/api/v1/occasions/[id]/me/route.ts`, `src/app/api/v1/session/route.ts`, `src/domains/occasions/service.ts`, `tests/integration/privacy.test.ts`

### PR 02.4 — Branch: `security/02-expiry-purge-privacy-ui` | Size: `M` (`~310` lines)
**PR Title:** `security(lifecycle): enforce synchronous 410 expiry, purge CLI, and /privacy + /closed UI`
**Description:** Enforce synchronous `410 EXPIRED` on stale requests, add `scripts/purge-expired.ts` (15-min cleanup under lock, `T32`), and create `/o/[id]/privacy` (`U14`) + `/o/[id]/closed` (`U13`).
**Acceptance criteria:**
- [ ] Expired occasions return `410` synchronously before purge runs; `scripts/purge-expired.ts` purges expired occasions idempotently (`T32`).
- [ ] `/o/[id]/privacy` clearly explains private fields, small-group inference caveat, expiry, and withdraw/close controls (`U14`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** PR 02.3
**Files likely touched:** `scripts/purge-expired.ts`, `src/app/o/[id]/{privacy,closed}/page.tsx`, `src/domains/occasions/service.ts`, `tests/integration/privacy.test.ts`

### PR 02.5 — Branch: `test/02-adversarial-privacy-e2e` | Size: `S` (`~240` lines)
**PR Title:** `test(privacy): add sentinel budget leak scan and multi-context attack E2E`
**Description:** Add Playwright & integration tests (`T06`, `T09`, `T10`, `T33`, `T49`) verifying `#token` fragment erasure, zero `localStorage` leaks, zero canary budget exposure in host DOM/HTTP/logs, and post-logout back-button safety.
**Acceptance criteria:**
- [ ] Canary private values never appear in shared HTTP responses, host DOM, `localStorage`/`sessionStorage`, or server logs.
- [ ] Fragment invite tokens are cleared immediately and never sent in `Referer` headers.
**Verification:**
- [ ] `pnpm test:integration && pnpm test:e2e -- tests/e2e/privacy.spec.ts`
**Dependencies:** PR 02.4
**Files likely touched:** `tests/e2e/privacy.spec.ts`, `tests/integration/privacy.test.ts`

### Checkpoint 2: Phase 02 Complete
- [ ] `T02`, `T04–T13`, `T19`, `T31–T33`, `T49` pass
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` pass

---

## Phase 03: Full Deterministic Solver, Consent & Repair

### PR 03.1 — Branch: `feat/03-solver-three-valued` | Size: `M` (`~380` lines)
**PR Title:** `feat(planning): implement pure 3-valued feasibility kernel (PASS/FAIL/UNKNOWN)`
**Description:** Modularize `src/domains/planning/{types,feasibility,solver}.ts` with exact docs 08/19 math across all 6 fact categories, `expiresAt`, `contested`, paid/redeemable exclusion, `capacity >= roster`, integer paise, and UTC/IST time + travel/buffer/`returnBy` rules (`T20–T23`).
**Acceptance criteria:**
- [ ] Missing, expired, contested, paid-unclear, or unverified diet/capacity facts evaluate to `UNKNOWN` (`NEEDS_EVIDENCE`), never `0` or `PASS`.
- [ ] Evaluates all candidate venue-slot pairs (`<= 210` pairs × `20` bundles × `12` members) without I/O.
**Verification:**
- [ ] `pnpm test -- tests/unit/solver.test.ts`
- [ ] `pnpm typecheck && pnpm lint && pnpm build`
**Dependencies:** Checkpoint 2
**Files likely touched:** `src/domains/planning/{types,feasibility,solver}.ts`, `tests/unit/solver.test.ts`

### PR 03.2 — Branch: `feat/03-solver-ranking-properties` | Size: `M` (`~330` lines)
**PR Title:** `feat(planning): add minimal-change + least-misery ranking and fast-check properties`
**Description:** Implement `src/domains/planning/{rank,canonical}.ts` (`preferredTags` `100..20`/default `50`, minimal venue/time delta, `min_i score_i`, stable tie-breaking, `<= 3` candidates) and `fast-check` property tests (`T16`, `T20–T23`).
**Acceptance criteria:**
- [ ] Candidates sort lexicographically by `(venueChanged, startDeltaAbsMin, -min_score, -sum_score, -expiryEpochMin, venueId, slotId)` capped at `3`.
- [ ] Property tests prove zero hard constraint violations, roster permutation invariance, and budget monotonicity.
**Verification:**
- [ ] `pnpm test -- tests/unit/solver.test.ts tests/unit/solver.properties.test.ts`
- [ ] `pnpm typecheck && pnpm lint`
**Dependencies:** PR 03.1
**Files likely touched:** `src/domains/planning/{rank,canonical,solver}.ts`, `tests/unit/solver.properties.test.ts`

### PR 03.3 — Branch: `feat/03-solve-quota-proposals` | Size: `M` (`~370` lines)
**PR Title:** `feat(planning): enforce 3-snapshot solve quota, 60s cooldown, and recomputed proposals`
**Description:** Extract `src/domains/planning/application.ts` enforcing `solve_run` snapshot fingerprints (max 3 lifetime snapshots per occasion, `>= 60s` cooldown, exact replay, stale finalize discard `T43`/`T50`) and proposal recomputation (`T17`, `T18`, `T25`).
**Acceptance criteria:**
- [ ] Exact same snapshot replays cached handles without consuming quota (`T17`); 4th distinct snapshot or `< 60s` retry fails (`T18`); reopen preserves quota count.
- [ ] Solver runs outside DB lock and re-checks rev/batch/expiry under `SELECT ... FOR UPDATE` before settling (`T50`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/repair.test.ts`
- [ ] `pnpm typecheck && pnpm build`
**Dependencies:** PR 03.2
**Files likely touched:** `src/domains/planning/application.ts`, `src/domains/occasions/service.ts`, `src/app/api/v1/occasions/[id]/{solve,proposals}/route.ts`, `tests/integration/repair.test.ts`

### PR 03.4 — Branch: `feat/03-repair-consent-receipts` | Size: `M` (`~350` lines)
**PR Title:** `feat(consent): harden repair transition, effective STALE, and receipt digest conflicts`
**Description:** Extract `src/domains/consent/service.ts` enforcing `POST /repair`, effective `STALE` when `validUntil` passes (`T26`), `DECLINE -> UNRESOLVED` (`T27`), and `request_digest` conflict `409` + superseded receipt flag (`D12`, `D13`, `T30`).
**Acceptance criteria:**
- [ ] Duplicate `ACCEPT` on current `rev` is idempotent without bumping `rev`; `DECLINE` supersedes plan and bumps `rev` cleanly (`T27`).
- [ ] Reusing an `Idempotency-Key` with altered body returns `409 IDEMPOTENCY_CONFLICT` (`T30`); `GET /receipt` reflects `superseded: true` after plan change (`T44`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/repair.test.ts`
- [ ] `pnpm typecheck && pnpm build`
**Dependencies:** PR 03.3
**Files likely touched:** `src/domains/consent/service.ts`, `src/app/api/v1/occasions/[id]/{repair,sim-receipt,receipt}/route.ts`, `tests/integration/repair.test.ts`

### PR 03.5 — Branch: `feat/03-price-cli-benchmark` | Size: `M` (`~320` lines)
**PR Title:** `feat(fixtures): add Bistro A->B price-change CLI and 50,400-check solver benchmark`
**Description:** Add `scripts/change-fixture-price.ts` (`T45`), `scripts/benchmark-solver.ts` (`T41`: `30×7×12×20 = 50,400` checks), and multi-connection DB race tests (`T24`, `T28–T30`, `T43`, `T50`).
**Acceptance criteria:**
- [ ] `scripts/change-fixture-price.ts` inserts immutable Bistro A ₹259 batch in `FIXTURE` DBs only (`T45`).
- [ ] `scripts/benchmark-solver.ts` prints measured median/p95 + hardware; concurrency tests prove zero stale `READY_SIM` or duplicate receipts (`T24`, `T29`).
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/concurrency.test.ts`
- [ ] `pnpm tsx scripts/benchmark-solver.ts`
**Dependencies:** PR 03.4
**Files likely touched:** `scripts/{change-fixture-price,benchmark-solver}.ts`, `package.json`, `tests/integration/concurrency.test.ts`

### Checkpoint 3: Phase 03 Complete
- [ ] Canonical Bistro A (`₹239`) -> price jump (`₹299`) -> Bistro B (`₹240`) repair -> unanimous consent -> `SIM-` receipt passes
- [ ] `T14–T30`, `T41`, `T43–T45`, `T50` pass with measured p95 recorded

---

## Phase 04: Read-Only Dineout MCP Adapter & Local Protocol Stub

### PR 04.1 — Branch: `feat/04-mcp-sdk-allowlist` | Size: `S` (`~160` source/test lines + lockfile)
**PR Title:** `feat(mcp): pin patched MCP SDK and enforce 3-tool Dineout read allowlist`
**Description:** Install patched `@modelcontextprotocol/sdk` (`GHSA-6prh-2h8m-c8cw` fix), align `fixtureAdapter.ts` tool names to `search_restaurants_dineout`, `get_restaurant_details`, `get_available_slots`, and block all write/unknown tools (`T35`).
**Acceptance criteria:**
- [ ] `pnpm audit` reports zero unpatched MCP SDK redirect vulnerabilities.
- [ ] Allowlist permits only the 3 documented Dineout read tools and rejects `book_table`, `get_booking_status`, cart, payment, and unknown tools (`T35`).
**Verification:**
- [ ] `pnpm test -- tests/unit/mcpAdapter.test.ts`
- [ ] `pnpm audit && pnpm typecheck`
**Dependencies:** Checkpoint 3
**Files likely touched:** `package.json`, `pnpm-lock.yaml`, `src/adapters/mcp/{allowlist,fixtureAdapter}.ts`, `tests/unit/mcpAdapter.test.ts`

### PR 04.2 — Branch: `feat/04-mcp-stub-normalizer` | Size: `M` (`~380` lines)
**PR Title:** `feat(mcp): add local protocol stub, response normalizer, and safety error gates`
**Description:** Build `scripts/mcp-stub.ts` local synthetic server + `src/adapters/mcp/{client,normalize,errors}.ts` (`initialize`/`tools/list`, `isError`, `structuredContent`/JSON envelope parsing, HTML/prompt-injection sanitization, `401/403/429/5xx/10s` timeout, cross-origin redirect rejection).
**Acceptance criteria:**
- [ ] Stub serves the 3 read tools over stdio/loopback HTTP labeled strictly synthetic; client performs zero auto-fanout (`T35`).
- [ ] Schema drift, `isError`, malformed text, cross-origin redirects, and HTML/prompt-injection fail closed to `UNKNOWN`/plain text (`T36–T38`).
**Verification:**
- [ ] `pnpm test -- tests/unit/mcpAdapter.test.ts`
- [ ] `pnpm typecheck && pnpm lint`
**Dependencies:** PR 04.1
**Files likely touched:** `scripts/mcp-stub.ts`, `src/adapters/mcp/{client,normalize,errors}.ts`, `tests/unit/mcpAdapter.test.ts`

### PR 04.3 — Branch: `feat/04-discovery-routes-evidence` | Size: `M` (`~310` lines)
**PR Title:** `feat(api): add host-only discovery endpoints (search, details, slots) and mode isolation`
**Description:** Add `POST /occasions/:id/discovery/{search,details,slots}` (`HOST` only, `capacityConfirmed: false`, zero raw DB persistence, immutable mode `T39`) and document runtime stub status in `docs/MCP_RUNTIME_EVIDENCE.md`.
**Acceptance criteria:**
- [ ] Non-hosts receive `403`; fixture mode executes zero external network requests (`T39`).
- [ ] Slots mark `capacityConfirmed: false` and separate `FREE_RESERVATION` from `PAID`.
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/mcpDiscovery.test.ts`
- [ ] `pnpm typecheck && pnpm build`
**Dependencies:** PR 04.2
**Files likely touched:** `src/app/api/v1/occasions/[id]/discovery/{search,details,slots}/route.ts`, `docs/MCP_RUNTIME_EVIDENCE.md`, `tests/integration/mcpDiscovery.test.ts`

### Checkpoint 4: Phase 04 Complete
- [ ] `T35–T39` pass; `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build` pass

---

## Phase 05: Warm Student UX (`U01–U14`), Client Integrity & 6-Context E2E

### PR 05.1 — Branch: `feat/05-design-tokens-api-client` | Size: `M` (`~370` lines)
**PR Title:** `feat(ui): implement warm design tokens, persistent badges, and CSRF polling client`
**Description:** Add doc09 warm ivory/deep-teal/apricot CSS tokens, `ModeBanner`/`EvidenceBadge`/`ErrorBanner`/`ConfirmDialog`, and in-memory `src/shared/api/client.ts` (`X-CSRF-Token`, `expectedRev`, `3s` visible polling + focus revalidation).
**Acceptance criteria:**
- [ ] Design tokens match doc09 (`#FAF7F2`, `#18201E`, `#17615B`, `#F4B36C`) with `44px` min button height and `prefers-reduced-motion`.
- [ ] API client avoids `localStorage` for private inputs, pauses offscreen polling, and clears memory on `401/403/404/410`.
**Verification:**
- [ ] `pnpm test -- tests/unit/apiClient.test.ts`
- [ ] `pnpm typecheck && pnpm lint`
**Dependencies:** Checkpoint 4
**Files likely touched:** `src/app/globals.css`, `src/shared/api/client.ts`, `src/components/{ModeBanner,EvidenceBadge,ErrorBanner,ConfirmDialog}.tsx`, `tests/unit/apiClient.test.ts`

### PR 05.2 — Branch: `feat/05-host-flow-screens` | Size: `M` (`~390` lines)
**PR Title:** `feat(ui): build host creation, lobby, discovery, and evidence screens (U01-U03, U06-U07)`
**Description:** Build/update `/`, `/new`, `/o/[id]` (lobby showing enrolled count only), `/o/[id]/discover`, and `/o/[id]/evidence` with zero registration wall and persistent source/capacity banners.
**Acceptance criteria:**
- [ ] Host can create an occasion, copy single-use `#token` invite links, browse fixture discovery, lock an evidence batch, and freeze roster without seeing private member fields (`T33`).
- [ ] Every screen renders persistent `ModeBanner` (`FIXTURE`) and explicit capacity disclaimers.
**Verification:**
- [ ] `pnpm typecheck && pnpm lint && pnpm build`
**Dependencies:** PR 05.1
**Files likely touched:** `src/app/{page,new}/page.tsx`, `src/app/o/[id]/{page,discover,evidence}/page.tsx`, `src/components/{EventSummary,InviteCard}.tsx`

### PR 05.3 — Branch: `feat/05-member-review-screens` | Size: `M` (`~390` lines)
**PR Title:** `feat(ui): build member join, private constraints, plans, and own review (U04-U05, U08-U09)`
**Description:** Build `/join` (fragment wipe), `/o/[id]/me` (INR string-to-paise keypad, meal/diet/time/travel/permission), `/o/[id]/plans` (`<= 3` redacted options), and `/o/[id]/review` (`PersonalBreakdown` + Accept/Decline).
**Acceptance criteria:**
- [ ] Member screens center cleanly without host navigation rail (`doc20`) and convert decimal INR strings to integer paise cleanly.
- [ ] `/o/[id]/review` shows only own meal, itemized upper total, and personal cap margin (`I04`).
**Verification:**
- [ ] `pnpm typecheck && pnpm lint && pnpm build`
**Dependencies:** PR 05.2
**Files likely touched:** `src/app/join/page.tsx`, `src/app/o/[id]/{me,plans,review}/page.tsx`, `src/components/{PrivateBudgetInput,PlanCard,PersonalBreakdown,ConsentActions}.tsx`

### PR 05.4 — Branch: `feat/05-agreement-repair-receipt-ui` | Size: `M` (`~340` lines)
**PR Title:** `feat(ui): build generic agreement, repair recovery, and SIM receipt screens (U10-U12)`
**Description:** Build `/o/[id]/agreement` (generic waiting/ready status, zero vote counts), `/o/[id]/repair` (version-superseded recovery), and `/o/[id]/receipt` (`ReceiptCard` with **"SIMULATED — No reservation made"** + `GET /receipt` refresh recovery).
**Acceptance criteria:**
- [ ] `/agreement` shows zero approval counts or identities and disables stale controls immediately on `rev` mismatch.
- [ ] `/receipt` survives browser refresh via `GET /receipt` and displays `superseded` state if facts later change (`T44`, `T48`).
**Verification:**
- [ ] `pnpm typecheck && pnpm lint && pnpm build`
**Dependencies:** PR 05.3
**Files likely touched:** `src/app/o/[id]/{agreement,repair,receipt}/page.tsx`, `src/components/{StatusPanel,RecoveryNotice,ReceiptCard}.tsx`

### PR 05.5 — Branch: `test/05-six-context-e2e-a11y` | Size: `M` (`~320` lines)
**PR Title:** `test(e2e): add 6-context canonical repair E2E and responsive/a11y suite`
**Description:** Add Playwright 6-context repair E2E (`T34`: Bistro A `₹239` -> price jump `₹299` -> Bistro B `₹240` -> unanimous re-approval -> `SIM-` receipt) plus `T40`/`T44`/`T48` checks (`360×800`, `390×844`, `768×1024`, `1440×900`, `200%` zoom, keyboard, `prefers-reduced-motion`).
**Acceptance criteria:**
- [ ] 6-context E2E passes end-to-end with zero live provider calls and zero private values in host DOM/storage (`T33`, `T34`).
- [ ] Zero horizontal overflow, clipped CTAs, or keyboard traps across all tested viewports (`T40`).
**Verification:**
- [ ] `pnpm test:e2e`
**Dependencies:** PR 05.4
**Files likely touched:** `tests/e2e/repair-journey.spec.ts`, `tests/e2e/a11y.spec.ts`

### Checkpoint 5: Phase 05 Complete (P0 Feature Freeze)
- [ ] `U01–U14` complete and passing `T33`, `T34`, `T40`, `T44`, `T48`
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` pass

---

## Phase 06: Field Research, Concept Testing & Commercial Model (Parallel Docs Track)

### PR 06.1 — Branch: `docs/06-research-validation` | Size: `S` (`~150` lines)
**PR Title:** `docs(research): record consented campus validation and paired concept task results`
**Description:** Document de-identified consented survey/interview/venue observations and AB/BA paired concept task comparisons (`T17`) in `engineering/reports/CAMPUS_VALIDATION.md` (keeping `docs/templates/*.csv` blank; reporting honest `n` or `PENDING` if uncollected).
**Acceptance criteria:**
- [ ] Zero fabricated survey counts, quotes, or permissions; `docs/templates/*.csv` remain clean header-only templates.
- [ ] Paired task analysis follows doc03/23 metrics honestly (`T17`).
**Verification:**
- [ ] Manual review against `docs/General docs/03_CAMPUS_VALIDATION_AND_EVALUATION.md`
**Dependencies:** Parallel from Phase 00 (finalized after Checkpoint 5)
**Files likely touched:** `engineering/reports/CAMPUS_VALIDATION.md`

### PR 06.2 — Branch: `docs/06-economics-demo-script` | Size: `S` (`~180` lines)
**PR Title:** `docs(business): verify economics sensitivity and draft 5-slide + 120s demo script`
**Description:** Reproduce `docs/verification/economics.py`, record Low/Base/High/PassDay sensitivity in `engineering/reports/ECONOMICS.md`, and draft the 5-slide outline + 120–165s demo script in `DEMO_SCRIPT.md`.
**Acceptance criteria:**
- [ ] `python docs/verification/economics.py` output reproduced accurately with clearly labeled assumptions vs observed inputs.
- [ ] Demo script & 5-slide outline preserve `FIXTURE` and `SIMULATED` disclosures.
**Verification:**
- [ ] `python docs/verification/economics.py`
**Dependencies:** PR 06.1
**Files likely touched:** `engineering/reports/{ECONOMICS,DEMO_SCRIPT}.md`

### Checkpoint 6: Phase 06 Complete
- [ ] `CAMPUS_VALIDATION.md`, `ECONOMICS.md`, and `DEMO_SCRIPT.md` reviewed with zero fabricated data

---

## Phase 07: Final Regression (`T01–T50`), Clean Clone & Release Readiness

### PR 07.1 — Branch: `test/07-openapi-contract-suite` | Size: `M` (`~300` lines)
**PR Title:** `test(contract): verify all 26 endpoints and DTOs against OpenAPI 3.1 schema (T46)`
**Description:** Add `tests/contract/openapi.test.ts` validating all 26 operations and 34 schemas in `docs/contracts/openapi.json` against running route handlers (`T46`).
**Acceptance criteria:**
- [ ] Every endpoint defined in `docs/contracts/openapi.json` validates strictly for success, error envelopes, and allowlisted DTO fields (`T46`).
**Verification:**
- [ ] `pnpm test -- tests/contract/openapi.test.ts`
**Dependencies:** Checkpoint 5
**Files likely touched:** `tests/contract/openapi.test.ts`, `package.json`

### PR 07.2 — Branch: `docs/07-release-regression-evidence` | Size: `M` (`~260` lines)
**PR Title:** `docs(release): verify clean clone (T47), failure drills, and T01-T50 acceptance ledger`
**Description:** Update `README.md` verified setup steps, execute clean-clone (`T47`) + failure rehearsals (`T32`, `T37`, `T39`, `T42`, `T43`), and compile `FINAL_ACCEPTANCE.md`, `RELEASE_RUNBOOK.md`, `KNOWN_LIMITATIONS.md`, and `engineering/handoffs/PHASE_07.md`.
**Acceptance criteria:**
- [ ] Fresh clone `pnpm install --frozen-lockfile && pnpm db:migrate && pnpm db:seed:fixture && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` succeeds (`T47`).
- [ ] All `T01–T50` rows recorded truthfully with actual commit/output evidence; tag `v0.1.0-demo` privately after user review.
**Verification:**
- [ ] Full suite: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build && pnpm audit`
**Dependencies:** PR 07.1, Checkpoint 6
**Files likely touched:** `README.md`, `engineering/reports/{FINAL_ACCEPTANCE,RELEASE_RUNBOOK,KNOWN_LIMITATIONS}.md`, `engineering/handoffs/PHASE_07.md`

### Checkpoint 7: Phase 07 Complete (Competition P0 Ready)
- [ ] Gates `G0–G7` verified; demo MP4 + `<= 5`-slide PDF verified locally before manual portal submission

---

## Phase 08: Optional Post-P0 Enhancements (Strictly Non-Blocking)

### PR 08.1 — Branch: `feat/08-scope-accounts-nl-parser` | Size: `S` (`~190` lines)
**PR Title:** `feat(optional): scope /dashboard to signed-in user and harden F16 NL parser`
**Description:** Scope `/dashboard` strictly to authenticated `user_account` sessions (zero unauthenticated occasion listing) and enforce `Origin` + `X-CSRF-Token` + `8 KiB` cap on `/api/v1/ai/parse-outing` (`F16`).
**Acceptance criteria:**
- [ ] `/dashboard` never exposes unauthenticated or cross-user occasions; `/login` & `/signup` stay optional.
- [ ] `POST /api/v1/ai/parse-outing` enforces `Origin`, `X-CSRF-Token`, and `8 KiB` body cap with zero external LLM calls.
**Verification:**
- [ ] `pnpm test:integration -- tests/integration/optionalFeatures.test.ts`
- [ ] `pnpm lint && pnpm typecheck && pnpm build`
**Dependencies:** Checkpoint 7 (or optional after Checkpoint 5)
**Files likely touched:** `src/app/dashboard/page.tsx`, `src/app/api/v1/ai/parse-outing/route.ts`, `tests/integration/optionalFeatures.test.ts`

### PR 08.2 — Branch: `feat/08-theme-a11y-and-oauth-gate` | Size: `S` (`~200` lines)
**PR Title:** `feat(optional): verify dark/light WCAG contrast and gate authorized Swiggy OAuth`
**Description:** Verify `ThemeToggle` contrast in light (`#FAF7F2`) and dark themes (`T40`) and keep host-only OAuth 2.1 PKCE discovery (`src/adapters/mcp/oauth.ts`) disabled behind `ALLOW_PROVIDER_READ=true` until Swiggy developer approval.
**Acceptance criteria:**
- [ ] Light and dark themes pass WCAG 2.2 AA contrast with legible `ModeBanner` & `EvidenceBadge`.
- [ ] Live OAuth stays disabled by default (`ALLOW_PROVIDER_READ=false`) with zero unapproved credentials.
**Verification:**
- [ ] `pnpm test -- tests/unit/oauthGate.test.ts`
- [ ] `pnpm test:e2e -- tests/e2e/a11y.spec.ts`
**Dependencies:** PR 08.1
**Files likely touched:** `src/components/ThemeToggle.tsx`, `src/adapters/mcp/oauth.ts`, `tests/unit/oauthGate.test.ts`, `tests/e2e/a11y.spec.ts`

### Checkpoint 8: Optional Enhancements Verified
- [ ] Core P0 (`T01–T50`) remains 100% green with Phase 08 features enabled or disabled
