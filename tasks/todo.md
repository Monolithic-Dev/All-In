# Implementation Todo: AllIn 2.0 (Phase-by-Phase Breakdown)

> **Instructions:** Execute one phase at a time in dependency order. Each task is sized Small (1–2 files) or Medium (3–5 files). Stop at each **Checkpoint** to verify all tests and review before moving on.

---

## Phase 00: Foundation & Contract Alignment

### Task 1: Validate full server environment & DB pool timeouts
**Description:** Align `src/server/env.ts`, `.env.example`, and `src/server/db/index.ts` with docs 17, 18, and 22 so startup fails closed on missing/invalid secrets and enforces bounded pool/statement/lock timeouts.
**Acceptance criteria:**
- [ ] `src/server/env.ts` validates `APP_ORIGIN`, `ALLIN_CSRF_KEY` (64 hex chars), `ALLOW_PROVIDER_READ` (default `false`), `ENABLE_FIXTURE_DEMO_CONTROLS` (default `false`), and `APP_TZ` (`Asia/Kolkata`), rejecting `LIVE` unless authorized.
- [ ] `.env.example` contains placeholder keys (no real secrets) matching all required env vars.
- [ ] `src/server/db/index.ts` configures bounded pool (`max: 5` dev / `10` demo) with `2s` lock timeout and `5s` statement timeout.
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/env.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** None
**Files likely touched:**
- `src/server/env.ts`
- `.env.example`
- `src/server/db/index.ts`
- `tests/unit/env.test.ts`
**Estimated scope:** Medium (4 files)

### Task 2: Sync PostgreSQL schema & migration with `schema_reference.sql`
**Description:** Add missing `CHECK` constraints, partial unique indexes (`member_one_active_host`, `plan_one_active`), and deferrable foreign keys (`occasion.batch_id`, `occasion.current_plan_id`) from `docs/contracts/schema_reference.sql` via a new Drizzle migration.
**Acceptance criteria:**
- [ ] `src/server/db/schema.ts` and new migration `drizzle/0002_*.sql` enforce `target_size BETWEEN 2 AND 12`, `expires_at <= created_at + interval '24 hours'`, `member_one_active_host`, and `plan_one_active`.
- [ ] `occasion.batch_id` and `occasion.current_plan_id` have `DEFERRABLE INITIALLY DEFERRED` scoped FKs.
- [ ] Running `pnpm db:migrate` on both clean and already-migrated test DBs succeeds idempotently.
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/db.test.ts`
- [ ] Manual check: `pnpm db:migrate` exits 0 cleanly
**Dependencies:** Task 1
**Files likely touched:**
- `src/server/db/schema.ts`
- `drizzle/0002_*.sql`
- `tests/integration/db.test.ts`
**Estimated scope:** Medium (3 files)

### Task 3: Standardize HTTP response envelope, shared money/time types & security headers
**Description:** Update `src/server/http/response.ts` and `src/shared/{money,time,mode}.ts` so every API endpoint uses `{ data, requestId }` / `{ error: { code, message }, requestId }`, `no-store`, `Referrer-Policy: no-referrer`, integer `MoneyPaise`, and explicit UTC/IST minute helpers.
**Acceptance criteria:**
- [ ] `jsonResponse` wraps payloads in `{ data, requestId }` and sets `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Request-Id`.
- [ ] `src/shared/money.ts` parses decimal INR strings to safe integer paise (`0..1000000`) without `parseFloat` rounding drift.
- [ ] `src/shared/time.ts` rejects offsetless ISO strings, normalizes to UTC epoch minutes, and formats Asia/Kolkata (`IST`).
**Verification:**
- [ ] Tests pass: `pnpm test`
- [ ] Build succeeds: `pnpm typecheck && pnpm lint`
**Dependencies:** None
**Files likely touched:**
- `src/server/http/response.ts`
- `src/shared/money.ts`
- `src/shared/time.ts`
- `src/shared/mode.ts`
- `tests/unit/moneyTime.test.ts`
**Estimated scope:** Medium (5 files)

### Task 4: Add fixture seed CLI & verify dossier integrity scripts
**Description:** Create `scripts/seed-fixture.ts` (wired to `pnpm db:seed:fixture`) using `docs/templates/demo_scenario.json` strictly gated to `APP_MODE=FIXTURE`, and verify `/healthz` and `/readyz` against Postgres.
**Acceptance criteria:**
- [ ] `scripts/seed-fixture.ts` refuses to run if `APP_MODE !== "FIXTURE"` and seeds canonical synthetic data idempotently.
- [ ] `/healthz` returns `200` without secrets; `/readyz` returns `503` when DB is unreachable and `200` when DB is up.
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/health.test.ts`
- [ ] Build succeeds: `pnpm build`
- [ ] Manual check: `python docs/verification/check_dossier.py` exits 0
**Dependencies:** Tasks 1–3
**Files likely touched:**
- `scripts/seed-fixture.ts`
- `package.json`
- `src/app/healthz/route.ts`
- `src/app/readyz/route.ts`
**Estimated scope:** Small (4 files)

### Checkpoint 0: Foundation Complete
- [ ] `docker compose up -d postgres postgres-test` healthy
- [ ] `pnpm db:migrate && pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass
- [ ] Review Phase 00 handoff before proceeding

---

## Phase 01: Contract-Aligned Vertical Slice

### Task 5: Align occasion bootstrap, invite redemption & shared DTO privacy
**Description:** Update `POST /api/v1/occasions`, `POST /api/v1/invites/redeem`, and `GET /api/v1/occasions/:id` to match `contracts/openapi.json`, removing `confirmedInputCount` / `approvalCounts` leaks and removing unauthenticated `GET /occasions` listing.
**Acceptance criteria:**
- [ ] `POST /occasions` requires `adultConsent: true`, `approvedContext: true`, `mode: "FIXTURE"`, sets `expiresAt = min(created + 24h, start + 2h)`, and returns `{ data: { occasionId, memberId, rev, csrf }, requestId }`.
- [ ] `GET /occasions/:id` returns strictly the allowlisted `Shared` DTO (zero `budgetPaise`, `confirmedInputCount`, or `approvalCounts`); unauthenticated `GET /occasions` list is removed.
- [ ] `POST /invites/redeem` requires `adultConsent: true` and returns `Boot` with `csrf`.
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/vertical.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Checkpoint 0
**Files likely touched:**
- `src/app/api/v1/occasions/route.ts`
- `src/app/api/v1/occasions/[id]/route.ts`
- `src/app/api/v1/invites/redeem/route.ts`
- `src/domains/occasions/service.ts`
**Estimated scope:** Medium (4 files)

### Task 6: Implement strict `expectedRev` & full `PrivateInput` schema on `/me` & `/freeze`
**Description:** Update `GET/PUT /api/v1/occasions/:id/me` and add `POST /api/v1/occasions/:id/freeze` to collect all private fields (`acceptedMealTypes`, `restrictions`, `preferredTags`, `returnBy`, `outboundUpperMin`, `returnUpperMin`, `transportUpperPaise`, `permitted`, `confirmed: true`) and lock the exact target roster.
**Acceptance criteria:**
- [ ] `PUT /occasions/:id/me` validates `expectedRev` and full `SaveInput` schema, storing AES-256-GCM encrypted payload.
- [ ] `POST /occasions/:id/freeze` verifies `HOST` role, `expectedRev`, active count `=== targetSize` (within `2..12`), and all confirmed inputs before transitioning `COLLECTING -> READY_TO_PLAN` (generic error otherwise, never leaking who hasn't submitted).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/vertical.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 5
**Files likely touched:**
- `src/app/api/v1/occasions/[id]/me/route.ts`
- `src/app/api/v1/occasions/[id]/freeze/route.ts`
- `src/domains/occasions/service.ts`
**Estimated scope:** Medium (3 files)

### Task 7: Wire vertical slice evidence batch, solve, explicit proposal & receipt routes
**Description:** Separate `POST /solve` (returns redacted candidate handles) from `POST /proposals` (locks active plan) and add `GET /proposal/me`, `POST /proposals/:planId/decision`, `POST /sim-receipt`, and `GET /receipt` matching `openapi.json`.
**Acceptance criteria:**
- [ ] `POST /evidence/batch` registers bounded fixture facts (`demo_scenario.json`); `POST /solve` returns `<= 3` redacted `Candidate` summaries without auto-proposing.
- [ ] `POST /proposals` creates `plan` + encrypted `assignment` + `HMAC-SHA256`; `GET /proposal/me` returns only actor's own breakdown; `POST /proposals/:planId/decision` updates consent toward `READY_SIM`.
- [ ] `POST /sim-receipt` issues idempotent `SIM-...` receipt only when `READY_SIM`; `GET /receipt` restores safe receipt after refresh.
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/vertical.test.ts`
- [ ] Build succeeds: `pnpm typecheck && pnpm build`
**Dependencies:** Task 6
**Files likely touched:**
- `src/app/api/v1/occasions/[id]/evidence/batch/route.ts`
- `src/app/api/v1/occasions/[id]/solve/route.ts`
- `src/app/api/v1/occasions/[id]/proposals/route.ts`
- `src/app/api/v1/occasions/[id]/proposal/me/route.ts`
- `src/app/api/v1/occasions/[id]/proposals/[planId]/decision/route.ts`
**Estimated scope:** Medium (5 files)

### Task 8: Wire minimal vertical UI (`/`, `/new`, `/join`, `/o/[id]`) without private leaks
**Description:** Connect the minimal end-to-end UI path using fragment-based invite links (`#token` cleared via `history.replaceState`), `FIXTURE` mode banner, and zero private counts on shared screens.
**Acceptance criteria:**
- [ ] `/` lets users create an outing (`/new`) or join via invite (`/join`) with zero login wall.
- [ ] `/join` reads `#token` from URL fragment, calls `POST /invites/redeem`, and clears the fragment before navigating.
- [ ] `/o/[id]` renders shared metadata without `confirmedInputCount` or `approvalCounts` and completes create -> join -> freeze -> solve -> propose -> accept -> simulated receipt across 2 browser contexts.
**Verification:**
- [ ] Tests pass: `pnpm test:e2e -- tests/e2e/vertical.spec.ts`
- [ ] Build succeeds: `pnpm build`
**Dependencies:** Task 7
**Files likely touched:**
- `src/app/page.tsx`
- `src/app/new/page.tsx`
- `src/app/join/page.tsx`
- `src/app/o/[id]/page.tsx`
- `tests/e2e/vertical.spec.ts`
**Estimated scope:** Medium (5 files)

### Checkpoint 1: Vertical Slice Complete
- [ ] 2-context Playwright vertical slice passes end-to-end against real Postgres
- [ ] `Shared` DTO contains zero private amounts, submission counts, or vote counts
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build` pass

---

## Phase 02: Identity, CSRF, Concurrency & Lifecycle Hardening

### Task 9: Tighten `Origin`, `X-CSRF-Token`, body size limits & session conflict rejection
**Description:** Harden `src/server/http/{auth,validation,response}.ts` and `src/server/security/{csrf,rateLimit,headers}.ts` to reject missing/foreign `Origin`, enforce per-session `X-CSRF-Token` on all authenticated mutations (including `PUT /me` & `DELETE /session`), enforce `64 KiB` / `8 KiB` body caps (`413`), `429 Retry-After`, and reject bootstrap over unrelated active sessions (`T49`).
**Acceptance criteria:**
- [ ] Missing or cross-origin `Origin` header on any write returns `403`; missing/invalid `X-CSRF-Token` on authenticated writes returns `403`.
- [ ] Oversized JSON returns `413 TOO_LARGE`; rate-limited requests return `429` with `Retry-After` integer seconds.
- [ ] `POST /occasions` or `POST /invites/redeem` with an existing active unrelated session cookie returns `409` unless logged out first (`T49`).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Checkpoint 1
**Files likely touched:**
- `src/server/http/auth.ts`
- `src/server/http/validation.ts`
- `src/server/security/csrf.ts`
- `src/server/security/rateLimit.ts`
- `tests/integration/privacy.test.ts`
**Estimated scope:** Medium (5 files)

### Task 10: Enforce `SELECT ... FOR UPDATE` locks, host RBAC & full AAD binding
**Description:** Wrap all occasion mutations in `SELECT ... FOR UPDATE` transactions, enforce `HOST` role on all host-only routes, include `domainType` + `inputVersion` in AES-256-GCM AAD, and ensure cross-occasion requests return `404`.
**Acceptance criteria:**
- [ ] Concurrent invite redemptions (`T04`) and roster joins (`T11`) serialize under `occasion` row lock (`active <= targetSize`, single-use invite).
- [ ] Non-host attempts on `invites`, `patch`, `freeze`, `reopen`, `discovery/*`, `evidence/batch`, `solve`, `proposals`, `repair`, `sim-receipt`, and `close` return `403`; cross-occasion requests return `404`.
- [ ] Tampering ciphertext/tag or swapping `memberId`/`occasionId`/`inputVersion` in AAD fails decryption cleanly (`T12`).
**Verification:**
- [ ] Tests pass: `pnpm test && pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 9
**Files likely touched:**
- `src/domains/occasions/service.ts`
- `src/server/security/crypto.ts`
- `tests/unit/crypto.test.ts`
- `tests/integration/privacy.test.ts`
**Estimated scope:** Medium (4 files)

### Task 11: Implement missing lifecycle endpoints (`revokeInvite`, `patch`, `reopen`, `leave`, `close`, `logout`)
**Description:** Add `DELETE /occasions/:id/invites/:inviteId`, `PATCH /occasions/:id`, `POST /occasions/:id/reopen`, `DELETE /occasions/:id/me`, `POST /occasions/:id/close`, and `DELETE /session`, ensuring material edits while frozen reset to `COLLECTING` and supersede plans/receipts (`D09`).
**Acceptance criteria:**
- [ ] Host can revoke pending invites, patch shared fields (invalidating plans & bumping `rev`), reopen roster, and close/purge occasion.
- [ ] Member `DELETE /me` withdraws member, deletes their `private_input`/`assignment`/`approval`, revokes their session cookie, and supersedes active plans (`T31`).
- [ ] `DELETE /session` revokes active session cookie cleanly.
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 10
**Files likely touched:**
- `src/app/api/v1/occasions/[id]/invites/[inviteId]/route.ts`
- `src/app/api/v1/occasions/[id]/reopen/route.ts`
- `src/app/api/v1/occasions/[id]/close/route.ts`
- `src/app/api/v1/session/route.ts`
- `src/app/api/v1/occasions/[id]/me/route.ts`
**Estimated scope:** Medium (5 files)

### Task 12: Add synchronous expiry enforcement, `scripts/purge-expired.ts` & `/privacy` + `/closed` pages
**Description:** Reject any access to expired occasions with `410 EXPIRED` synchronously, create idempotent `scripts/purge-expired.ts` (15-min cleanup under occasion lock), and build `U13 /o/[id]/closed` & `U14 /o/[id]/privacy` screens.
**Acceptance criteria:**
- [ ] Expired occasions return `410` on API access even before background cleanup runs (`D11`).
- [ ] `scripts/purge-expired.ts` removes expired occasions and cascaded private rows idempotently without touching active occasions (`T32`).
- [ ] `/o/[id]/privacy` documents private fields, small-group inference caveat, expiry, and withdraw/close actions (`U14`).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/privacy.test.ts`
- [ ] Build succeeds: `pnpm build`
**Dependencies:** Task 11
**Files likely touched:**
- `scripts/purge-expired.ts`
- `src/app/o/[id]/privacy/page.tsx`
- `src/app/o/[id]/closed/page.tsx`
- `src/domains/occasions/service.ts`
**Estimated scope:** Medium (4 files)

### Task 13: Adversarial security & sentinel leak test suite (`T05–T13`, `T19`, `T31–T33`, `T49`)
**Description:** Add comprehensive security/privacy integration and Playwright tests injecting canary budget values (`23900` / sentinel strings) and asserting zero exposure in shared DTOs, host DOM, `localStorage`, and logs.
**Acceptance criteria:**
- [ ] Automated tests verify `T04–T13`, `T19`, `T31–T33`, and `T49` against real `postgres-test` and isolated Playwright contexts.
- [ ] Sentinel private values never appear in shared HTTP responses, host DOM, `localStorage`/`sessionStorage`, or telemetry output.
**Verification:**
- [ ] Tests pass: `pnpm test:integration && pnpm test:e2e -- tests/e2e/privacy.spec.ts`
**Dependencies:** Task 12
**Files likely touched:**
- `tests/integration/privacy.test.ts`
- `tests/e2e/privacy.spec.ts`
**Estimated scope:** Small (2 files)

### Checkpoint 2: Privacy & Lifecycle Hardened
- [ ] All security/privacy tests (`T02`, `T04–T13`, `T19`, `T31–T33`, `T49`) pass
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` pass
- [ ] Review Phase 02 handoff before starting Phase 03

---

## Phase 03: Full Deterministic Solver, Consent & Repair

### Task 14: Upgrade pure solver kernel to full 3-valued feasibility (`PASS`/`FAIL`/`UNKNOWN`)
**Description:** Refactor `src/domains/planning/solver.ts` into pure modular domain files (`types`, `feasibility`, `rank`, `solver`, `canonical`) implementing docs 08 and 19 exact arithmetic and 3-valued truth rules across multiple venue-slot pairs.
**Acceptance criteria:**
- [ ] Evaluates all `6` fact categories (`MENU`, `CHARGE`, `ROUTE`, `SLOT`, `CAPACITY`, `DIET`), explicit `expiresAt`, `contested`, paid/redeemable exclusion (`bookingPaise > 0 -> UNKNOWN`), and `capacity >= roster`.
- [ ] Computes `U = meal + tax + mandatory + max(candTravel, memberTravel) + booking` in integer paise and time checks (`departure >= windowStart`, `return <= min(windowEnd, returnBy)` on same IST date with `bufferMin`).
- [ ] Missing, expired, contested, or unverified diet/allergy/capacity facts produce `UNKNOWN` (`NEEDS_EVIDENCE`), never `0` or `PASS`.
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/solver.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Checkpoint 2
**Files likely touched:**
- `src/domains/planning/types.ts`
- `src/domains/planning/feasibility.ts`
- `src/domains/planning/solver.ts`
- `tests/unit/solver.test.ts`
**Estimated scope:** Medium (4 files)

### Task 15: Implement deterministic preference scoring, minimal-change & least-misery ranking
**Description:** Add `src/domains/planning/rank.ts` and `canonical.ts` to pick each member's best passing bundle, score `preferredTags` (`100,80,60,40,20`, default `50`), rank candidates by `(venueChanged, startDeltaAbsMin, -min_score, -sum_score, -expiry, venueId, slotId)`, and return `<= 3` redacted candidates.
**Acceptance criteria:**
- [ ] Ranking strictly preserves original venue/time first, then maximizes worst-member score (`least misery`), then total score, with deterministic ASCII tie-breaking.
- [ ] Candidate list capped at `3` with opaque UUID handles and zero exposed scores, budgets, or rejection counts.
- [ ] `fast-check` property tests (`T16`, `T20–T23`) prove zero hard violations, permutation invariance, and budget monotonicity.
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/solver.test.ts tests/unit/solver.properties.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 14
**Files likely touched:**
- `src/domains/planning/rank.ts`
- `src/domains/planning/canonical.ts`
- `tests/unit/solver.properties.test.ts`
**Estimated scope:** Medium (3 files)

### Task 16: Implement `solve_run` quota (3 snapshots / 60s cooldown) & `POST /proposals`
**Description:** Add `solve_run` fingerprint ledger enforcing max 3 distinct solved snapshots per occasion lifetime (`D07`), 60s cooldown, exact snapshot cache replay, stale-finalize discard (`T43`, `T50`), and explicit `POST /proposals` recomputation with `HMAC-SHA256`.
**Acceptance criteria:**
- [ ] Same snapshot fingerprint replays cached candidate handles without consuming quota (`T17`); 4th distinct snapshot or `< 60s` retry fails cleanly (`T18`), and reopen does not reset quota.
- [ ] Solver executes outside DB lock and re-checks rev/batch/expiry under `SELECT ... FOR UPDATE` before settling (`T50`).
- [ ] `POST /proposals` recomputes chosen `candidateId`, signs canonical plan with `HMAC-SHA256`, and stores per-member AES-GCM encrypted `assignment`.
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/repair.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 15
**Files likely touched:**
- `src/domains/occasions/service.ts`
- `src/app/api/v1/occasions/[id]/solve/route.ts`
- `src/app/api/v1/occasions/[id]/proposals/route.ts`
- `tests/integration/repair.test.ts`
**Estimated scope:** Medium (4 files)

### Task 17: Harden consent, `POST /repair`, effective `STALE` & receipt `request_digest`
**Description:** Enforce exact plan revision/HMAC/expiry verification on `POST /proposals/:planId/decision`, add `POST /occasions/:id/repair`, and enforce `request_digest` mismatch `409` + superseded receipt history (`D12`, `D13`).
**Acceptance criteria:**
- [ ] Duplicate `ACCEPT` on current `rev` is idempotent without bumping `rev`; `DECLINE` supersedes plan, bumps `rev`, and transitions to `UNRESOLVED` without leaking identity/count (`T27`).
- [ ] Expired `validUntil` maps effective state to `STALE` on reads and blocks new accepts/receipts (`T26`).
- [ ] `POST /sim-receipt` rejects same `Idempotency-Key` with different request digest (`409 IDEMPOTENCY_CONFLICT`, `T30`), and `GET /receipt` exposes `superseded: true` after plan changes (`T44`).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/repair.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 16
**Files likely touched:**
- `src/domains/occasions/service.ts`
- `src/app/api/v1/occasions/[id]/repair/route.ts`
- `src/app/api/v1/occasions/[id]/sim-receipt/route.ts`
- `src/app/api/v1/occasions/[id]/receipt/route.ts`
- `tests/integration/repair.test.ts`
**Estimated scope:** Medium (5 files)

### Task 18: Add canonical Bistro A -> B price-change CLI & solver benchmark (`T41`, `T45`)
**Description:** Create `scripts/change-fixture-price.ts` (dev/fixture-only CLI updating Bistro A from ₹199 to ₹259 meal as an immutable fact batch) and `scripts/benchmark-solver.ts` benchmarking `30×7×12×20 = 50,400` checks.
**Acceptance criteria:**
- [ ] `scripts/change-fixture-price.ts` refuses non-`FIXTURE` DBs, inserts new immutable `fact_batch`, and triggers `STALE` -> repair to Bistro B (`₹240`) (`T45`).
- [ ] `scripts/benchmark-solver.ts` runs warmup + 30+ iterations of `210` pairs × `12` members × `20` bundles and prints actual measured median & p95 latency (`T41`, target `< 150ms` pure kernel).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/repair.test.ts`
- [ ] Manual check: `pnpm tsx scripts/benchmark-solver.ts` records hardware + p95
**Dependencies:** Task 17
**Files likely touched:**
- `scripts/change-fixture-price.ts`
- `scripts/benchmark-solver.ts`
- `package.json`
- `tests/integration/repair.test.ts`
**Estimated scope:** Medium (4 files)

### Task 19: Concurrency race integration tests (`T24`, `T28–T30`, `T43`, `T50`)
**Description:** Test parallel Postgres connections racing accept vs price/input change, concurrent `sim-receipt` submissions, and server-restart/pending-run recovery.
**Acceptance criteria:**
- [ ] Simultaneous `ACCEPT` + price/input edit never produces `READY_SIM` on stale plan (`T24`, `T50`).
- [ ] Simultaneous duplicate `sim-receipt` calls produce at most one `sim_receipt` row (`T29`).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/concurrency.test.ts`
**Dependencies:** Task 18
**Files likely touched:**
- `tests/integration/concurrency.test.ts`
**Estimated scope:** Small (1 file)

### Checkpoint 3: Solver, Consent & Repair Verified
- [ ] Canonical 6-member Bistro A -> price jump -> Bistro B repair -> unanimous re-approval -> `SIM-` receipt passes
- [ ] All of `T14–T30`, `T41`, `T43–T45`, `T50` pass; actual solver p95 recorded
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build` pass

---

## Phase 04: Read-Only Dineout MCP Adapter & Local Protocol Stub

### Task 20: Pin patched `@modelcontextprotocol/sdk` & align tool allowlist
**Description:** Install patched `@modelcontextprotocol/sdk` (`>=1.32.0` / `@modelcontextprotocol/client >=2.3.0` fixing `GHSA-6prh-2h8m-c8cw`), replace mismatched tool names in `fixtureAdapter.ts`, and create `src/adapters/mcp/allowlist.ts` permitting only `search_restaurants_dineout`, `get_restaurant_details`, and `get_available_slots`.
**Acceptance criteria:**
- [ ] `package.json` & `pnpm-lock.yaml` pin patched `@modelcontextprotocol/sdk` (`pnpm audit` reports no unpatched redirect advisory).
- [ ] Allowlist strictly permits only the 3 read-only Dineout tool names and rejects `book_table`, `get_booking_status`, cart, payment, and unknown tools (`T35`).
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/mcpAdapter.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Checkpoint 3
**Files likely touched:**
- `package.json`
- `pnpm-lock.yaml`
- `src/adapters/mcp/allowlist.ts`
- `src/adapters/mcp/fixtureAdapter.ts`
- `tests/unit/mcpAdapter.test.ts`
**Estimated scope:** Medium (5 files)

### Task 21: Implement local MCP protocol stub (`scripts/mcp-stub.ts`) & normalization gate
**Description:** Build an unmistakably synthetic local MCP server (`scripts/mcp-stub.ts`) over stdio/loopback HTTP using the 3 documented read tools, plus `src/adapters/mcp/{client,normalize,errors}.ts` handling `isError`, `structuredContent`/JSON envelope parsing, schema drift, and `401/403/429(Retry-After)/5xx/10s timeout`.
**Acceptance criteria:**
- [ ] Client executes `initialize` -> `tools/list` allowlist check -> explicit one-venue call with zero auto-fanout (`T35`).
- [ ] Schema drift, `isError: true`, malformed payloads, cross-origin redirects, and HTML/prompt-injection strings fail closed to `UNKNOWN`/plain escaped text (`T36`, `T38`).
- [ ] `401`, `403`, `429 Retry-After`, `10s` timeout, and single bounded `5xx` read retry behave per doc19 (`T37`).
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/unit/mcpAdapter.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 20
**Files likely touched:**
- `scripts/mcp-stub.ts`
- `src/adapters/mcp/client.ts`
- `src/adapters/mcp/normalize.ts`
- `src/adapters/mcp/errors.ts`
- `tests/unit/mcpAdapter.test.ts`
**Estimated scope:** Medium (5 files)

### Task 22: Wire host-only discovery endpoints (`search`, `details`, `slots`) & mode isolation
**Description:** Implement `POST /api/v1/occasions/:id/discovery/{search,details,slots}` scoped strictly to `HOST`, preventing `FIXTURE`/`STAGING`/`LIVE` mixing, returning `roughCostForTwoPaise` + `capacityConfirmed: false`, and storing zero raw provider payloads in DB.
**Acceptance criteria:**
- [ ] Non-hosts receive `403`; fixture mode executes zero external network requests (`T39`).
- [ ] `slots` explicitly marks `capacityConfirmed: false` and separates `FREE_RESERVATION` from `PAID`.
- [ ] Mode cannot be switched after occasion creation (`D16`, `I19`).
**Verification:**
- [ ] Tests pass: `pnpm test:integration -- tests/integration/mcpDiscovery.test.ts`
- [ ] Build succeeds: `pnpm typecheck`
**Dependencies:** Task 21
**Files likely touched:**
- `src/app/api/v1/occasions/[id]/discovery/search/route.ts`
- `src/app/api/v1/occasions/[id]/discovery/details/route.ts`
- `src/app/api/v1/occasions/[id]/discovery/slots/route.ts`
- `tests/integration/mcpDiscovery.test.ts`
**Estimated scope:** Medium (4 files)

### Task 23: Document actual MCP runtime evidence & stub boundary
**Description:** Record actual `tools/list` stub output, SDK version, and authorized-live status (honestly marking live Swiggy access as blocked/pending unless authenticated) in `docs/MCP_RUNTIME_EVIDENCE.md`.
**Acceptance criteria:**
- [ ] `docs/MCP_RUNTIME_EVIDENCE.md` records pinned SDK version, stub `tools/list` verification, and candid live authorization status without fabricated claims.
**Verification:**
- [ ] Manual check: `pnpm test` passes with zero live network calls
**Dependencies:** Task 22
**Files likely touched:**
- `docs/MCP_RUNTIME_EVIDENCE.md`
**Estimated scope:** Small (1 file)

### Checkpoint 4: MCP Adapter & Evidence Verified
- [ ] `T35–T39` pass against local MCP stub and mock failure harness
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm build` pass

---

## Phase 05: Warm Student UX (`U01–U14`), Client Integrity & 6-Context E2E

### Task 24: Implement doc09 warm design tokens, `ModeBanner`, `EvidenceBadge` & typed API client
**Description:** Add warm ivory/deep-teal/apricot design tokens in `src/app/globals.css`, reusable `ModeBanner` / `EvidenceBadge` / `ErrorBanner` / `ConfirmDialog` components, and `src/shared/api/client.ts` managing `X-CSRF-Token`, `expectedRev`, `Idempotency-Key`, and `3s` visible-tab polling with focus revalidation.
**Acceptance criteria:**
- [ ] Tokens match doc09 palette (`#FAF7F2`, `#18201E`, `#17615B`, `#F4B36C`) with `44px` min CTA height and `prefers-reduced-motion` support.
- [ ] API client stores CSRF/drafts strictly in memory (zero `localStorage` for private inputs), stops polling when hidden/terminal, and clears state on `401/403/404/410`.
**Verification:**
- [ ] Build succeeds: `pnpm typecheck && pnpm lint`
**Dependencies:** Checkpoint 4
**Files likely touched:**
- `src/app/globals.css`
- `src/shared/api/client.ts`
- `src/components/ModeBanner.tsx`
- `src/components/EvidenceBadge.tsx`
- `src/components/ErrorBanner.tsx`
**Estimated scope:** Medium (5 files)

### Task 25: Build host creation & lobby wireflow (`U01 /`, `U02 /new`, `U03 /o/[id]`, `U06 /discover`, `U07 /evidence`)
**Description:** Split monolithic occasion page into clean mobile-first screens for landing (`U01` with zero login wall), 2-step creation wizard (`U02`), host lobby (`U03` showing enrolled roster size only, invite copy, freeze/reopen), discovery (`U06`), and evidence batch review (`U07`).
**Acceptance criteria:**
- [ ] Host can complete `/` -> `/new` -> `/o/[id]` -> `/discover` -> `/evidence` -> freeze without any registration wall or private member count leaks.
- [ ] Invite copy copies `#token` fragment link once; `U06` & `U07` display persistent source/limitation labels.
**Verification:**
- [ ] Build succeeds: `pnpm typecheck && pnpm build`
**Dependencies:** Task 24
**Files likely touched:**
- `src/app/page.tsx`
- `src/app/new/page.tsx`
- `src/app/o/[id]/page.tsx`
- `src/app/o/[id]/discover/page.tsx`
- `src/app/o/[id]/evidence/page.tsx`
**Estimated scope:** Medium (5 files)

### Task 26: Build member join & private review wireflow (`U04 /join`, `U05 /me`, `U08 /plans`, `U09 /review`)
**Description:** Implement fragment-clearing `/join` (`U04`), strict INR keypad private constraints `/o/[id]/me` (`U05`), max-3 shortlisted plans `/o/[id]/plans` (`U08`), and narrow centered own-breakdown review `/o/[id]/review` (`U09`).
**Acceptance criteria:**
- [ ] `/o/[id]/me` converts exact decimal INR strings to integer paise and isolates member inputs from host rail.
- [ ] `/o/[id]/review` renders only the actor's own meal breakdown, itemized upper total, personal cap margin, and equally accessible Accept/Decline buttons.
**Verification:**
- [ ] Build succeeds: `pnpm typecheck && pnpm build`
**Dependencies:** Task 25
**Files likely touched:**
- `src/app/join/page.tsx`
- `src/app/o/[id]/me/page.tsx`
- `src/app/o/[id]/plans/page.tsx`
- `src/app/o/[id]/review/page.tsx`
**Estimated scope:** Medium (4 files)

### Task 27: Build agreement, repair & simulated receipt screens (`U10 /agreement`, `U11 /repair`, `U12 /receipt`)
**Description:** Implement generic group agreement status (`U10`, zero vote counts), superseded recovery view (`U11`), and unmistakable simulated receipt (`U12` with `GET /receipt` refresh recovery and `SIM-` reference).
**Acceptance criteria:**
- [ ] `/o/[id]/agreement` displays generic waiting/ready/unresolved status with zero approval counts or identities; disables stale buttons immediately.
- [ ] `/o/[id]/receipt` displays **"SIMULATED — No reservation made"** and survives page refresh via `GET /receipt` (`T44`, `T48`).
**Verification:**
- [ ] Build succeeds: `pnpm typecheck && pnpm build`
**Dependencies:** Task 26
**Files likely touched:**
- `src/app/o/[id]/agreement/page.tsx`
- `src/app/o/[id]/repair/page.tsx`
- `src/app/o/[id]/receipt/page.tsx`
- `src/components/ReceiptCard.tsx`
**Estimated scope:** Medium (4 files)

### Task 28: Full 6-context Playwright E2E, responsive & accessibility verification (`T33`, `T34`, `T40`, `T44`, `T48`)
**Description:** Run end-to-end Playwright suite with 6 isolated browser contexts executing the canonical Bistro A (`₹239`) -> price jump (`₹299`) -> repair to Bistro B (`₹240`) -> unanimous re-approval -> `SIM-` receipt journey, plus responsive (`360/390/768/1440`, `200%` zoom), keyboard, and reduced-motion checks.
**Acceptance criteria:**
- [ ] `T34` 6-context repair journey passes end-to-end with zero live provider calls.
- [ ] `T33` verifies zero private budgets/counts in host DOM/network/storage; `T40` verifies zero horizontal overflow or clipped CTAs across `360×800`, `390×844`, `768×1024`, and `1440×900`.
**Verification:**
- [ ] Tests pass: `pnpm test:e2e`
- [ ] Manual check: inspect synthetic screenshots in `engineering/screenshots/`
**Dependencies:** Task 27
**Files likely touched:**
- `tests/e2e/repair-journey.spec.ts`
- `tests/e2e/a11y.spec.ts`
**Estimated scope:** Small (2 files)

### Checkpoint 5: Full P0 Product & UX Complete
- [ ] `U01–U14` wired and passing `T33`, `T34`, `T40`, `T44`, `T48`
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build` pass
- [ ] Feature freeze for competition P0; review Phase 05 handoff

---

## Phase 06: Field Research, Concept Testing & Commercial Model (Parallel Track)

### Task 29: Collect & de-identify consented adult campus survey, interviews & venue quotes
**Description:** Execute doc03/23 fieldwork outside the app DB (target 60–100 adult survey responses, 8–12 interviews, 2–3 permissioned venue menu/capacity checks) storing de-identified results privately, or record candid blocker if incomplete.
**Acceptance criteria:**
- [ ] `docs/templates/*.csv` remain clean blank templates in repo; real de-identified research stored under private `research/` with 30-day raw deletion plan.
- [ ] Zero fabricated survey counts, quotes, or permissions.
**Verification:**
- [ ] Manual check: `python docs/verification/check_dossier.py` passes; `engineering/reports/CAMPUS_VALIDATION.md` reports exact `n` or `PENDING`
**Dependencies:** Parallel from Phase 00 (finalized after Checkpoint 5)
**Files likely touched:**
- `engineering/reports/CAMPUS_VALIDATION.md`
**Estimated scope:** Small (1 report file + offline fieldwork)

### Task 30: Run counterbalanced AB/BA concept tasks (`T17`) & verify economics (`economics.py`)
**Description:** Conduct 8–12 paired adult concept tasks (WhatsApp poll + Dineout vs AllIn fixture) using identical synthetic evidence and run `docs/verification/economics.py` with measured/hypothetical sensitivity clearly labeled.
**Acceptance criteria:**
- [ ] Paired comparison logs decision time, hard violations, privacy exposures, and failure codes honestly (`T17`).
- [ ] `python docs/verification/economics.py` output reproduced and recorded in `engineering/reports/ECONOMICS.md`.
**Verification:**
- [ ] Manual check: `python docs/verification/economics.py` exits 0
**Dependencies:** Checkpoint 5, Task 29
**Files likely touched:**
- `engineering/reports/ECONOMICS.md`
**Estimated scope:** Small (1 file)

### Task 31: Draft 5-slide deck outline & 120–165s demo script
**Description:** Write `engineering/reports/DEMO_SCRIPT.md` and slide-by-slide outline separating real campus findings from clearly labeled fictional Bistro A -> Bistro B walkthrough.
**Acceptance criteria:**
- [ ] Covers 5 slides matching doc12/23 and 70/30 rubric, with explicit fixture/simulated disclosures and zero unverified claims.
**Verification:**
- [ ] Manual check: teammate review against doc12 release checklist
**Dependencies:** Task 30
**Files likely touched:**
- `engineering/reports/DEMO_SCRIPT.md`
**Estimated scope:** Small (1 file)

### Checkpoint 6: Research & Business Case Verified
- [ ] `CAMPUS_VALIDATION.md`, `ECONOMICS.md`, and `DEMO_SCRIPT.md` reviewed with zero fabricated numbers

---

## Phase 07: Final Regression (`T01–T50`), Clean Clone & Competition Release

### Task 32: Implement automated OpenAPI conformance test suite (`T46`)
**Description:** Add `tests/contract/openapi.test.ts` validating every request/response schema and status code of the implemented `/api/v1` endpoints against `docs/contracts/openapi.json` (26 operations, 34 schemas).
**Acceptance criteria:**
- [ ] All 26 operations in `docs/contracts/openapi.json` are implemented and verified against Zod/JSON Schema (`T46`).
- [ ] No extra unallowlisted fields leak in shared or error responses.
**Verification:**
- [ ] Tests pass: `pnpm test -- tests/contract/openapi.test.ts`
**Dependencies:** Checkpoint 5
**Files likely touched:**
- `tests/contract/openapi.test.ts`
- `package.json`
**Estimated scope:** Small (2 files)

### Task 33: Clean-clone setup, dependency audit & failure rehearsal (`T32`, `T37`, `T39`, `T42`, `T43`, `T47`)
**Description:** Verify a fresh clone from `README.md` (`pnpm install --frozen-lockfile`, `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed:fixture`, `pnpm build`, `pnpm start`), run `pnpm audit`, and rehearse DB-down, MCP-disabled, expiry purge, and restart recovery.
**Acceptance criteria:**
- [ ] Fresh clone setup succeeds cleanly (`T47`) with zero committed `.env` secrets.
- [ ] `pnpm audit` shows zero open critical/high exploitable vulnerabilities; failure drills (`T32`, `T37`, `T39`, `T42`, `T43`) pass.
**Verification:**
- [ ] Tests pass: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e && pnpm build`
**Dependencies:** Task 32
**Files likely touched:**
- `README.md`
- `engineering/reports/RELEASE_RUNBOOK.md`
**Estimated scope:** Small (2 files)

### Task 34: Complete `T01–T50` acceptance ledger & known limitations report
**Description:** Populate `engineering/reports/FINAL_ACCEPTANCE.md` and `KNOWN_LIMITATIONS.md` mapping every requirement `F01–F18`, `N01–N11`, `I01–I20`, and `T01–T50` to actual command outputs, dates, and commits.
**Acceptance criteria:**
- [ ] Every test ID `T01–T50` has an actual `PASS`, `FAIL`, or `BLOCKED` entry with command evidence; zero critical/high open issues.
**Verification:**
- [ ] Manual check: `python docs/verification/check_dossier.py && python docs/verification/reference_rules.py` exit 0
**Dependencies:** Task 33, Checkpoint 6
**Files likely touched:**
- `engineering/reports/FINAL_ACCEPTANCE.md`
- `engineering/reports/KNOWN_LIMITATIONS.md`
**Estimated scope:** Small (2 files)

### Task 35: Record private demo MP4, compile 5-slide PDF & verify portal submission checklist
**Description:** Record the 2–3 minute synthetic demo video, export the `<= 5`-slide PDF, verify both files open cleanly with private permissions and zero leaked credentials, and tag `v0.1.0-demo` privately for manual user submission.
**Acceptance criteria:**
- [ ] Demo video shows all 6 roles, Bistro A -> price jump -> Bistro B repair -> `SIM-` receipt with unmistakable `FIXTURE` and `SIMULATED` banners.
- [ ] Release checklist in doc12 checked; user approves before any manual portal upload.
**Verification:**
- [ ] Manual check: playback of MP4 and inspection of all `<= 5` PDF pages
**Dependencies:** Task 34
**Files likely touched:**
- `engineering/handoffs/PHASE_07.md`
**Estimated scope:** Small (1 handoff file + offline media artifacts)

### Checkpoint 7: Competition P0 Ready for Submission
- [ ] Gates `G0–G7` verified and signed off
- [ ] Private tag `v0.1.0-demo` created; no unapproved public deploy/push

---

## Phase 08: Optional Post-P0 Enhancements (Strictly Non-Blocking)

### Task 36: Scope optional `/dashboard`, `user_account` & `F16` NL parser without breaking P0 privacy
**Description:** Audit/harden existing PR #7/#8 additions (`src/app/{dashboard,login,signup,profile}/page.tsx`, `/api/v1/occasions`, `/api/v1/ai/parse-outing`) so `/dashboard` requires authenticated `user_account` ownership (never listing global occasions) and `F16` only pre-fills `/new` with explicit confirmation.
**Acceptance criteria:**
- [ ] Unauthenticated `GET /api/v1/occasions` never returns other users' occasions; `/login` & `/signup` stay strictly optional.
- [ ] `POST /api/v1/ai/parse-outing` enforces `Origin`, `X-CSRF-Token`, and `8 KiB` body limit with zero external LLM calls.
**Verification:**
- [ ] Tests pass: `pnpm test && pnpm test:integration && pnpm build`
**Dependencies:** Checkpoint 7 (or optional after Checkpoint 5)
**Files likely touched:**
- `src/app/api/v1/occasions/route.ts`
- `src/app/api/v1/ai/parse-outing/route.ts`
- `src/app/dashboard/page.tsx`
**Estimated scope:** Medium (3 files)

### Task 37: Verify optional dark/light theme contrast & authorized Swiggy OAuth staging (if approved)
**Description:** Verify `ThemeToggle` contrast in both light (`#FAF7F2`) and dark modes (`T40`), and wire host-only Swiggy OAuth 2.1 PKCE discovery only if developer portal approval and redirect URI are granted.
**Acceptance criteria:**
- [ ] Light and dark themes pass WCAG 2.2 AA contrast checks and keep `ModeBanner` / `EvidenceBadge` legible.
- [ ] Live OAuth stays disabled (`ALLOW_PROVIDER_READ=false`) unless explicit developer authorization is configured.
**Verification:**
- [ ] Tests pass: `pnpm test:e2e -- tests/e2e/a11y.spec.ts`
**Dependencies:** Task 36
**Files likely touched:**
- `src/components/ThemeToggle.tsx`
- `src/adapters/mcp/oauth.ts`
**Estimated scope:** Small (2 files)

### Checkpoint 8: Optional Enhancements Verified
- [ ] Removing Phase 08 features leaves `T01–T50` passing; enabled features pass privacy and contrast checks
