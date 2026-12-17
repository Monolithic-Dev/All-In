# Technology decisions and implementation baseline
**Selection: TypeScript modular monolith.** Exact release versions pin at private repo init; verify current official docs and dependency advisories. Node 24 LTS branch documented at [Node releases](https://nodejs.org/en/about/previous-releases). No guessed versions. Fixture prototype runs offline.

| Layer | Decision | Why / tradeoff |
|---|---|---|
| Web/server | Next.js App Router, React, strict TypeScript, Node runtime | One app, route handlers + server-only DAL, shared types; no second Python service |
| Package | pnpm lockfile, exact dependencies, Node version file | Reproducible; pin supported patched release |
| UI | Tailwind CSS, accessible Radix/shadcn primitives if useful, own styling, Lucide, original permitted imagery and CSS motion | Premium student UX without cloning |
| State | Server authoritative, fetch, abort controller and hooks, generic status poll 3–5s when visible with backoff | No Redis/WebSocket required; revision check |
| DB | PostgreSQL Docker Compose, Drizzle ORM + migrations, transactions/row locks | Concurrent consent/restart safety; no dual DB implementation |
| Validation | Zod strict write schemas; typed DTOs and API contract | Provider payload untrusted, missing explicit |
| Solver | Pure TypeScript finite enumeration, fast-check properties | Transparent exact solution for independent bundles, no GPU |
| Agent | Deterministic state machine and tool allowlist; optional local parser -> confirmed fields | No autonomous external calls; no AI for arithmetic |
| MCP | Official TS SDK/client, server-side Streamable HTTP and OAuth PKCE | [Security advisory](https://github.com/modelcontextprotocol/typescript-sdk/security/advisories/GHSA-6prh-2h8m-c8cw): redirect vulnerability fixed in SDK v1 >=1.32.0 or separate client >=2.3.0; verify patched stable release & API, deny cross-origin redirects |
| Test | Vitest, fast-check, Playwright distinct contexts, accessibility tooling, DB tests | Unit, property, concurrency and end-to-end |
| CI | Private GitHub repo, Actions lint/tsc/test/build/e2e, dependency audit | Industry standards without overhead; no PR secrets |
| Ops | Local compose, private recording. Approved private single Node instance + managed Postgres India only after review | No public site by default |
| Observability | Redacted counts/duration, health/readiness, request ID | No budgets/provider payloads, no trackers |
| Python | uv for optional de-identified research analysis and offline reference only; DuckDB if dataset merits | Avoid maintaining two runtimes |

## ADRs
ADR-01 Monolith vs microservices: monolith; extract only when justified by scale/partner isolation.
ADR-02 Postgres vs SQLite/in-memory: real transactional roster/consent concurrency; fallback local installed Postgres if Docker unavailable, not silent semantics switch.
ADR-03 Enumeration vs LLM/CP-SAT: exact finite search for independent bundles and deterministic hard constraints. Revisit CP-SAT only after shared plate/capacity coupling pilot.
ADR-04 DAL: server-only access; role-specific DTOs. No private DB object passed to browser/client props.
ADR-05 Access: local stub first, authorised staging/live reads optional. No book/cancel/payment despite tool availability. Host-only live data until group sharing expressly approved.
ADR-06 Persistence: AES-GCM field-level private input encryption, hashed tokens, no raw provider payload/credentials persisted. Session adapter data in memory, process restart loses provider evidence -> recheck. Local fixtures synthetic and durable. No HTTP caching.
ADR-07 Coordination: transactional version checks + polling; approvals do not increment event revision; material edit invalidates all.
ADR-08 Branding: distinct independent student-centric experience; permitted assets only, no UI imitation. Private contest materials.
ADR-09 Provider policy: exact approved origins, actual runtime schema, SDK OAuth discovery, no arbitrary URL and no unauthorised calls. Lock validated patched SDK. Recheck advisories when installing.
ADR-10 Modes: same state machine, permanent fixture/staging/live label; no mixed candidate batch. Live response not visible to other participants without provider permission.

## Repository (private)
```text
allin/
  app/                         # App Router pages and route handlers
  src/
    domains/{occasions,participants,evidence,planning,consent,receipts}/
    adapters/{fixture,swiggy}/
    server/{db,auth,security,telemetry}/
    components/{ui,occasion,participant,planning}/
    shared/{contracts,money,time}/
  db/{schema,migrations,seed}/
  fixtures/
  tests/{unit,property,integration,e2e}/
  scripts/
  docs/
  compose.yml
  .env.example
  pnpm-lock.yaml
  .github/workflows/ci.yml
```
No monorepo tooling until actual split. Server-only modules use explicit boundary. Browser gets role DTOs only. Use loopback DB port; no credentials committed. Zod schemas shared only for public DTOs. Pure solver no I/O, inject clock and scoped snapshot. Migrations not destructive schema push. Docs 06–10 govern.

## References
[Next DAL/auth](https://nextjs.org/docs/app/guides/authentication), [Drizzle](https://orm.drizzle.team/docs/overview), [SDK OAuth](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/clients/oauth.md), [Playwright isolation](https://playwright.dev/docs/browser-contexts), [Swiggy access](https://mcp.swiggy.com/builders/docs/operate/access/). SDK main branch may differ from pinned version; verify actually installed API. No AllIn dependencies installed in this documentation turn.
