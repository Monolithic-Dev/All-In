# Implementation Plan: AllIn 2.0 End-to-End Spec Alignment & Rebuild

## Overview
AllIn 2.0 is a privacy-preserving group dining and outing recovery application built for the Swiggy Food for Thought 2.0 competition. Rather than starting from scratch or throwing away valid existing work, this plan audits the current Next.js 15 + PostgreSQL + Drizzle codebase in `src/` against the full specification (`docs/General docs/01`–`24`, `docs/contracts/openapi.json`, and `docs/contracts/schema_reference.sql`), keeps modules that already match, fixes privacy/contract gaps, and completes missing capabilities phase-by-phase from Phase 00 through Phase 08.

## Architecture Decisions
- **Modular Next.js 15 Monolith + PostgreSQL 16 + Drizzle ORM:** Preserve the existing TypeScript stack (`src/app`, `src/domains`, `src/server`, `src/adapters`, `src/shared`, `drizzle/`). No microservices, Redis, or external LLM runtime for P0.
- **Keep-vs-Fix-vs-Build Strategy:**
  - *Keep/Reuse:* `compose.yaml`, `drizzle/0000`–`0001`, `src/server/security/crypto.ts` (AES-256-GCM + canonical JSON HMAC-SHA256), `src/app/healthz` & `readyz`, and the test harnesses in `tests/`.
  - *Fix/Harden:* Remove `confirmedInputCount` & `approvalCounts` from `SharedView` (`I04`); scope or remove unauthenticated `GET /api/v1/occasions` listing; enforce `X-CSRF-Token`, strict `Origin`, `HOST` role checks, `expectedRev`, `SELECT ... FOR UPDATE`, and `413`/`429 Retry-After`; upgrade `solver.ts` from single-candidate check to full 3-valued (`PASS`/`FAIL`/`UNKNOWN`) multi-candidate minimal-change + least-misery kernel; fix MCP tool names to `search_restaurants_dineout`, `get_restaurant_details`, `get_available_slots`.
  - *Build Missing:* Missing OpenAPI endpoints (`freeze`, `reopen`, `repair`, `proposals`, `proposal/me`, `proposals/:planId/decision`, `discovery/*`, `evidence/batch`, `receipt` GET, `close`, `DELETE /session`), `solve_run` 3-snapshot lifetime quota + 60s cooldown, `@modelcontextprotocol/sdk` local stub, dedicated `U01–U14` mobile-first screens, `scripts/purge-expired.ts`, `scripts/change-fixture-price.ts`, `scripts/benchmark-solver.ts`, OpenAPI conformance suite (`T46`), and 6-context Playwright E2E tests (`T33`, `T34`, `T40`).
- **Isolate Post-P0 Enhancements (Phase 08):** Move optional user accounts (`/login`, `/signup`, `/profile`, `/dashboard`), `F16` deterministic NL parser (`/api/v1/ai/parse-outing`), dark/light theme toggle, and authorized live OAuth staging to Phase 08 so they never introduce a registration wall on `/` or leak occasion lists.

## Dependency Graph
```text
Phase 00: Env, DB constraints/indexes, HTTP envelope, seed CLI
   │
   ├── Phase 01: Core Vertical Slice (26-op OpenAPI vertical path, zero-leak Shared DTO)
   │       │
   │       └── Phase 02: Identity, CSRF/Origin, Row Locks, Lifecycle, Expiry Purge
   │               │
   │               ├── Phase 03: Full 3-Valued Solver, Quota, Proposals, Consent, Repair, Receipt
   │               │       │
   │               │       └── Phase 04: Swiggy Dineout MCP Read Adapter & Local Protocol Stub
   │               │               │
   │               │               └── Phase 05: U01–U14 Warm UX, Polling, 6-Context Playwright & A11y
   │               │                       │
   │               │                       └── Phase 08: Optional Account/AI/Theme/OAuth Hardening
   │               │
   │               └── Phase 06 (Parallel Research Lane): Consented Campus Survey, Tasks & Economics
   │
   └── Phase 07: Clean-Clone Verification, T01–T50 Regression, Demo Video & 5-Slide Deck
```

## Task List Index
Full tasks, acceptance criteria, dependencies, and verification commands are tracked in [`tasks/todo.md`](todo.md):
- **Phase 00 — Foundation & DB Alignment:** Tasks 1–4 + Checkpoint 0
- **Phase 01 — Contract-Aligned Vertical Slice:** Tasks 5–8 + Checkpoint 1
- **Phase 02 — Identity, CSRF, Concurrency & Lifecycle:** Tasks 9–13 + Checkpoint 2
- **Phase 03 — Full Deterministic Solver, Consent & Repair:** Tasks 14–19 + Checkpoint 3
- **Phase 04 — Read-Only Dineout MCP Adapter & Stub:** Tasks 20–23 + Checkpoint 4
- **Phase 05 — U01–U14 UX, Client Integrity & Multi-Context E2E:** Tasks 24–28 + Checkpoint 5
- **Phase 06 — Field Research, Concept Testing & Economics (Human + Analysis):** Tasks 29–31 + Checkpoint 6
- **Phase 07 — Full Regression (`T01–T50`), Clean Clone & Submission:** Tasks 32–35 + Checkpoint 7
- **Phase 08 — Optional Post-P0 Enhancements Audit:** Tasks 36–37 + Checkpoint 8

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Existing `src/` routes/UI conflict with strict OpenAPI/privacy rules | High | Audit and refactor route-by-route using `docs/contracts/openapi.json` and `T46` contract tests; remove `approvalCounts` and unauthenticated occasion listing early in Phases 01–02. |
| Swiggy live MCP developer approval or campus fieldwork unavailable before deadline | High | Keep `APP_MODE=FIXTURE` + local `@modelcontextprotocol/sdk` stub as first-class P0 path; keep `docs/templates/*.csv` honest and never fabricate research responses. |
| Concurrent consent vs price/input edit race conditions | High | Wrap all mutations in Postgres transactions locking `occasion` (`SELECT ... FOR UPDATE`), verify `expectedRev` + `HMAC-SHA256`, and test races directly against `postgres-test`. |
| Scope creep from optional login/AI/theme features | Medium | Defer all optional polish to Phase 08 after `G0–G7` pass; preserve zero-registration-wall on `/` and `/join`. |

## Open Questions
- Should `/dashboard` and `user_account` (`/login`, `/signup`, `/profile`) be kept scoped exclusively to signed-in users' own created/joined occasions in Phase 08, or removed completely for the competition build to minimize attack surface?
- Has the team already started collecting consented student survey/interview data outside the repo, or is campus fieldwork still pending?
- Has Swiggy developer portal access/redirect URI been approved yet, or should Phase 04 target the local MCP stub + fixture mode only?
