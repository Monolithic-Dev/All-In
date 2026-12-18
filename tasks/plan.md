# Implementation Plan: AllIn 2.0 End-to-End PR-Sliced Rebuild

## Overview
AllIn 2.0 is a privacy-preserving group dining and outing recovery application built for the Swiggy Food for Thought 2.0 competition. This plan audits the existing Next.js 15 + PostgreSQL + Drizzle codebase in `src/` against the full specification (`docs/General docs/01`–`24`, `docs/contracts/openapi.json`, and `docs/contracts/schema_reference.sql`), keeps modules that already comply, fixes privacy/contract gaps, and decomposes all work across **Phases 00–08** into **31 PR-sized vertical/atomic slices**.

Every PR slice is designed to stay **`<= ~400` changed lines**, carry **one single purpose**, ship **tests alongside code**, and remain **independently mergeable** into `main`.

## Architecture Decisions
- **Modular Next.js 15 Monolith + PostgreSQL 16 + Drizzle ORM:** Preserve the existing TypeScript stack (`src/app`, `src/domains`, `src/server`, `src/adapters`, `src/shared`, `drizzle/`). No microservices, Redis, or external LLM runtime for P0.
- **Keep-vs-Fix-vs-Build Strategy:**
  - *Keep/Reuse:* `compose.yaml`, `drizzle/0000`–`0001`, `src/server/security/crypto.ts` (AES-256-GCM + canonical JSON HMAC-SHA256), `src/app/healthz` & `readyz`, and the test harnesses in `tests/`.
  - *Fix/Harden:* Remove `confirmedInputCount` & `approvalCounts` from `SharedView` (`I04`); remove unauthenticated `GET /api/v1/occasions` listing; enforce `X-CSRF-Token`, strict `Origin`, `HOST` role checks, `expectedRev`, `SELECT ... FOR UPDATE`, and `413`/`429 Retry-After`; upgrade `solver.ts` from single-candidate check to full 3-valued (`PASS`/`FAIL`/`UNKNOWN`) multi-candidate minimal-change + least-misery kernel; fix MCP tool names to `search_restaurants_dineout`, `get_restaurant_details`, `get_available_slots`.
  - *Build Missing:* Missing OpenAPI endpoints (`freeze`, `reopen`, `repair`, `proposals`, `proposal/me`, `proposals/:planId/decision`, `discovery/*`, `evidence/batch`, `receipt` GET, `close`, `DELETE /session`), `solve_run` 3-snapshot lifetime quota + 60s cooldown, `@modelcontextprotocol/sdk` local stub, dedicated `U01–U14` mobile-first screens, `scripts/purge-expired.ts`, `scripts/change-fixture-price.ts`, `scripts/benchmark-solver.ts`, OpenAPI conformance suite (`T46`), and 6-context Playwright E2E tests (`T33`, `T34`, `T40`).
- **PR Slicing Rules:**
  - Target `<= ~400` human-written changed lines per PR (auto-generated `drizzle/meta/` snapshots and `pnpm-lock.yaml` excluded from hand-written budget, with code/SQL kept small).
  - Never split tests into a separate PR from the code they verify (every PR ships its unit/integration/e2e coverage).
  - Isolate optional PR #7/#8 additions (`/login`, `/signup`, `/profile`, `/dashboard`, `F16` NL parser, theme toggle, authorized OAuth) in **Phase 08** so P0 can freeze and ship cleanly after Phase 07.

## Dependency Graph
```text
Phase 00 (PR 00.1 -> 00.2 -> 00.3 -> 00.4)
   │
   └── Phase 01 (PR 01.1 -> 01.2 -> 01.3 -> 01.4 -> 01.5)
           │
           └── Phase 02 (PR 02.1 -> 02.2 -> 02.3 -> 02.4 -> 02.5)
                   │
                   ├── Phase 03 (PR 03.1 -> 03.2 -> 03.3 -> 03.4 -> 03.5)
                   │       │
                   │       └── Phase 04 (PR 04.1 -> 04.2 -> 04.3)
                   │               │
                   │               └── Phase 05 (PR 05.1 -> 05.2 -> 05.3 -> 05.4 -> 05.5)
                   │                       │
                   │                       ├── Phase 07 (PR 07.1 -> 07.2)
                   │                       │
                   │                       └── Phase 08 (PR 08.1, PR 08.2 — Optional)
                   │
                   └── Phase 06 (PR 06.1 -> 06.2 — Parallel Field Research & Economics)
```

## PR Slice Index (Phases 00–08)
Full acceptance criteria, verification commands, exact files, and checkpoints live in [`tasks/todo.md`](todo.md):

| PR ID | Branch Name | PR Title | Size / Est. Diff |
|---|---|---|---|
| PR 00.1 | `feat/00-foundation` *(current)* | `feat(foundation): enforce server env contract and DB timeouts` | `S` (`~140` lines) |
| PR 00.2 | `feat/00-schema-constraints` | `feat(db): align Drizzle schema and migration with schema_reference.sql` | `M` (`~200` lines + meta) |
| PR 00.3 | `feat/00-http-money-time` | `feat(shared): standardize HTTP envelope, headers, MoneyPaise, and IST time helpers` | `M` (`~280` lines) |
| PR 00.4 | `feat/00-fixture-seed-cli` | `feat(scripts): add fixture-gated seed CLI and health/readyz unit checks` | `S` (`~180` lines) |
| PR 01.1 | `feat/01-bootstrap-shared-dto` | `feat(occasions): align create/redeem bootstrap and zero-leak Shared DTO` | `M` (`~300` lines) |
| PR 01.2 | `feat/01-private-input-freeze` | `feat(participants): add full SaveInput schema, expectedRev, and host roster freeze` | `M` (`~320` lines) |
| PR 01.3 | `feat/01-vertical-solve-propose` | `feat(planning): decouple solve candidates from explicit proposal creation` | `M` (`~360` lines) |
| PR 01.4 | `feat/01-decision-receipt-routes` | `feat(consent): wire version-bound decision and refresh-safe simulated receipt routes` | `M` (`~280` lines) |
| PR 01.5 | `feat/01-vertical-ui-e2e` | `feat(ui): wire zero-login vertical slice flow and 2-context Playwright smoke` | `M` (`~360` lines) |
| PR 02.1 | `security/02-origin-csrf-limits` | `security(http): enforce strict Origin, per-session X-CSRF-Token, body caps, and 429 Retry-After` | `M` (`~320` lines) |
| PR 02.2 | `security/02-row-locks-rbac-aad` | `security(domain): add SELECT FOR UPDATE locks, HOST RBAC, and versioned AAD` | `M` (`~340` lines) |
| PR 02.3 | `feat/02-lifecycle-endpoints` | `feat(lifecycle): add invite revoke, patch, reopen, withdraw, close, and session logout` | `M` (`~350` lines) |
| PR 02.4 | `security/02-expiry-purge-privacy-ui` | `security(lifecycle): enforce synchronous 410 expiry, purge CLI, and /privacy + /closed UI` | `M` (`~310` lines) |
| PR 02.5 | `test/02-adversarial-privacy-e2e` | `test(privacy): add sentinel budget leak scan and multi-context attack E2E` | `S` (`~240` lines) |
| PR 03.1 | `feat/03-solver-three-valued` | `feat(planning): implement pure 3-valued feasibility kernel (PASS/FAIL/UNKNOWN)` | `M` (`~380` lines) |
| PR 03.2 | `feat/03-solver-ranking-properties` | `feat(planning): add minimal-change + least-misery ranking and fast-check properties` | `M` (`~330` lines) |
| PR 03.3 | `feat/03-solve-quota-proposals` | `feat(planning): enforce 3-snapshot solve quota, 60s cooldown, and recomputed proposals` | `M` (`~370` lines) |
| PR 03.4 | `feat/03-repair-consent-receipts` | `feat(consent): harden repair transition, effective STALE, and receipt digest conflicts` | `M` (`~350` lines) |
| PR 03.5 | `feat/03-price-cli-benchmark` | `feat(fixtures): add Bistro A->B price-change CLI and 50,400-check solver benchmark` | `M` (`~320` lines) |
| PR 04.1 | `feat/04-mcp-sdk-allowlist` | `feat(mcp): pin patched MCP SDK and enforce 3-tool Dineout read allowlist` | `S` (`~160` lines + lockfile) |
| PR 04.2 | `feat/04-mcp-stub-normalizer` | `feat(mcp): add local protocol stub, response normalizer, and safety error gates` | `M` (`~380` lines) |
| PR 04.3 | `feat/04-discovery-routes-evidence` | `feat(api): add host-only discovery endpoints (search, details, slots) and mode isolation` | `M` (`~310` lines) |
| PR 05.1 | `feat/05-design-tokens-api-client` | `feat(ui): implement warm design tokens, persistent badges, and CSRF polling client` | `M` (`~370` lines) |
| PR 05.2 | `feat/05-host-flow-screens` | `feat(ui): build host creation, lobby, discovery, and evidence screens (U01-U03, U06-U07)` | `M` (`~390` lines) |
| PR 05.3 | `feat/05-member-review-screens` | `feat(ui): build member join, private constraints, plans, and own review (U04-U05, U08-U09)` | `M` (`~390` lines) |
| PR 05.4 | `feat/05-agreement-repair-receipt-ui` | `feat(ui): build generic agreement, repair recovery, and SIM receipt screens (U10-U12)` | `M` (`~340` lines) |
| PR 05.5 | `test/05-six-context-e2e-a11y` | `test(e2e): add 6-context canonical repair E2E and responsive/a11y suite` | `M` (`~320` lines) |
| PR 06.1 | `docs/06-research-validation` | `docs(research): record consented campus validation and paired concept task results` | `S` (`~150` lines) |
| PR 06.2 | `docs/06-economics-demo-script` | `docs(business): verify economics sensitivity and draft 5-slide + 120s demo script` | `S` (`~180` lines) |
| PR 07.1 | `test/07-openapi-contract-suite` | `test(contract): verify all 26 endpoints and DTOs against OpenAPI 3.1 schema (T46)` | `M` (`~300` lines) |
| PR 07.2 | `docs/07-release-regression-evidence` | `docs(release): verify clean clone (T47), failure drills, and T01-T50 acceptance ledger` | `M` (`~260` lines) |
| PR 08.1 | `feat/08-scope-accounts-nl-parser` | `feat(optional): scope /dashboard to signed-in user and harden F16 NL parser` | `S` (`~190` lines) |
| PR 08.2 | `feat/08-theme-a11y-and-oauth-gate` | `feat(optional): verify dark/light WCAG contrast and gate authorized Swiggy OAuth` | `S` (`~200` lines) |

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| `src/domains/occasions/service.ts` (`836` lines) causes oversized PR diffs | High | Split handlers into focused domain services (`planning/application.ts`, `consent/service.ts`) during Phases 01–03 so each PR stays `<= ~400` lines. |
| Swiggy live MCP developer approval or campus fieldwork unavailable before deadline | High | Keep `APP_MODE=FIXTURE` + local `@modelcontextprotocol/sdk` stub as first-class P0 path; keep `docs/templates/*.csv` honest and never fabricate research responses. |
| Concurrent consent vs price/input edit race conditions | High | Wrap all mutations in Postgres transactions locking `occasion` (`SELECT ... FOR UPDATE`), verify `expectedRev` + `HMAC-SHA256`, and test races directly against `postgres-test`. |
| Scope creep from optional login/AI/theme features | Medium | Defer all optional polish to Phase 08 after `G0–G7` pass; preserve zero-registration-wall on `/` and `/join`. |

## Open Questions
- Should `/dashboard`, `/login`, `/signup`, and `/profile` stay scoped behind `requireUser` in Phase 08, or be removed for the competition build to keep the surface minimal?
- Has the team started collecting real consented campus survey/interview data yet, or is fieldwork still pending?
- Has Swiggy developer portal access/redirect URI been approved yet, or should Phase 04 target the local MCP stub + `FIXTURE` mode?
