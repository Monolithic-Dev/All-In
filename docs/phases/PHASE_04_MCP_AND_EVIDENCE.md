# Phase 04 — Mcp And Evidence

**Branch:** `feat/04-evidence-mcp`
**Prerequisite:** accepted Phase 03 handoff (research lane may run in parallel)

## Original approved brief
# Phase 04 — MCP adapter, evidence and authorised feasibility
**Prompt:** Read docs 05,07,08,10,14. Exact names only. No invented endpoints, unapproved tokens, bookings/payments. If access absent, local protocol stub only.
1. Select patched official TS SDK per advisory GHSA-6prh-2h8m-c8cw and later advisories; pin, test SDK imports. Local protocol stub with three documented read tool names and fictional contract fixtures (not Swiggy server). SDK initialize/list/call, no arbitrary proxy.
2. Adapter normalization, isError/structuredContent/JSON envelope, validate known shape, missing unknown. Search -> user-selected details -> explicitly check slots. Session scope, origin allowlist, no auto fanout, distinct modes.
3. Discovery/evidence UI: cost-for-two rough, not actual structured prices; capacity independent, free slot not free meal. Permissioned manual facts separate, no scraping. Host-only live unless approved sharing.
4. Mock missing tools/schema drift, timeout, 401/403/429 Retry-After/5xx, malicious text/redirect. No writes. If authorised and redirect approved, host initiates official OAuth, runtime list, one relevant chosen read sequence, close; status only no raw logs. If unavailable explicitly report stub, no real booking.
5. Optional local intent parser only after tests, confirmed fields, no external model or tool access.
**Gate:** T11/T04/T15. Stub proves protocol not live execution; distinct source labels. Branch feat/04-evidence-mcp; commit feat: integrate read-only Dineout contract adapter.

## Independently executable Claude Code / Codex prompt

Copy this entire section through the end of the file into the coding agent. Keep the complete package in the repository.

## Execution protocol (applies to this phase)
You are the staff engineer implementing AllIn in the existing private repository. Read the root README, docs 01–14, this phase and previous actual handoff. Inspect `git status --short`, `git branch --show-current`, `git log -5 --oneline`, existing package scripts, AGENTS.md and migrations. Preserve unrelated work; never reset, force push or overwrite user changes. Use the named branch from the previous accepted commit. If it exists, resume it. Do not initialise a second app or duplicate domains. The normative docs override illustrative file names below; record any necessary change as ADR with affected FR/NFR/test and update contracts before code. Use strict TypeScript, server-only modules, Zod strict input/output, integer paise and UTC instants. Fixture default; no provider mutations, real reservations or payment. Do not print tokens, private inputs or raw provider bodies. Do not expose a public deployment. Implement actual code, not placeholders or a plan-only response. Run commands and report actual exit codes; if blocked, report exactly why and what remains. Never fabricate evidence. Optional work must not block P0.

## Git, verification and handoff
Use small Conventional Commits for schema, domain logic, UI and tests as applicable. Stage only intended paths, inspect `git diff --check` and `git diff --cached`; no secrets. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build` as relevant to implemented scope; missing scripts are a blocker or explicitly not yet introduced, not a pass. Use isolated test DB and no live network in automated tests. Record command, exit status, date, commit, environment, failures and skipped tests in `engineering/handoffs/PHASE_04.md`. Include changed files, migration IDs, API changes, FR/NFR/T coverage, screenshots where relevant, remaining risks and exact next command. Open private PR if remote and permissions exist; teammate reviews diff and actual checks, merge only after gate passes and approval; otherwise leave branch ready and report. Rollback via revert of reviewed commit; never destructive DB rollback on real data; restore synthetic backup or forward corrective migration. No phase is marked complete on documentation alone.

## Phase-specific implementation specification
### Normative cross-references (Docs 15–24)
Read `docs/General docs/07_API_AND_MCP_CONTRACTS.md`, `14_EVIDENCE_REGISTER.md`, `15_IMPLEMENTATION_DECISION_REGISTER.md` (D14–D16), `17_HTTP_CONTRACT_AND_CLIENT_BEHAVIOUR.md`, and `19_SOLVER_EVIDENCE_AND_MCP_IMPLEMENTATION.md`.
- **Exact Swiggy Dineout MCP allowlist (doc07/14/19):**
  - Only the 3 documented read-only tool names are allowed: `search_restaurants_dineout`, `get_restaurant_details`, `get_available_slots`.
  - Never allowlist or call `book_table`, `get_booking_status`, `create_cart`, `get_payment_options`, `check_payment_status`, `confirm_order`, or `report_error`.
  - Pin patched `@modelcontextprotocol/sdk` (`>=1.32.0` for v1 or `@modelcontextprotocol/client >=2.3.0` per advisory `GHSA-6prh-2h8m-c8cw`) and deny cross-origin redirects.
- **Discovery endpoints & mode isolation (doc07/17/19):**
  - Implement host-only endpoints: `POST /api/v1/occasions/:id/discovery/search`, `POST /api/v1/occasions/:id/discovery/details`, `POST /api/v1/occasions/:id/discovery/slots`, and `POST /api/v1/occasions/:id/evidence/batch`.
  - Enforce explicit one-venue-at-a-time user actions (no automatic fanout/prefetch), `roughCostForTwoPaise` labeled as non-guaranteed estimate, `capacityConfirmed: false` on slots (free slot inventory != group seating capacity), `isError` checked first, and `structuredContent` or bounded JSON text envelope validated strictly via Zod.
  - `APP_MODE=FIXTURE` cannot be mixed with `STAGING`/`LIVE` in a batch or switched by the client; optional live reads stay memory-only in host session (TTL <= 15m).

### Existing codebase audit (`src/` vs specification)
- **Already present:** `src/adapters/mcp/fixtureAdapter.ts`, `src/app/api/v1/mcp/status/route.ts`, `src/app/integrations/page.tsx`, `tests/unit/mcpAdapter.test.ts`.
- **Gaps to fix in Phase 04:**
  1. `fixtureAdapter.ts` currently lists `allowedTools: ["search_venues", "get_menu_facts", "get_slot_facts"]` — must be aligned to `["search_restaurants_dineout", "get_restaurant_details", "get_available_slots"]`.
  2. Missing `@modelcontextprotocol/sdk` local protocol stub (`scripts/mcp-stub.ts`) exposing the 3 documented read tools over stdio/loopback Streamable HTTP with runtime `tools/list` allowlist check (`T35`).
  3. Missing `POST /occasions/:id/discovery/{search,details,slots}` routes, `401/403/429(Retry-After)/5xx/timeout(10s)` error handling, schema drift rejection (`T36`), malicious HTML/prompt-injection inert escaping (`T38`), and `U06 /o/[id]/discover` + `U07 /o/[id]/evidence` UI flow.

### Files and contracts
Align `src/adapters/mcp/{client,allowlist,normalize,errors,fixtureAdapter}.ts`, `src/app/api/v1/occasions/[id]/discovery/{search,details,slots}/route.ts`, `src/app/api/v1/occasions/[id]/evidence/batch/route.ts`, `scripts/mcp-stub.ts`, `src/app/o/[id]/{discover,evidence}/page.tsx`, and `tests/unit/mcpAdapter.test.ts`.
### Tasks
1. Pin patched `@modelcontextprotocol/sdk`, replace tool names with `search_restaurants_dineout`, `get_restaurant_details`, and `get_available_slots`, and implement `scripts/mcp-stub.ts` local protocol stub (explicitly labeled synthetic, never real Swiggy).
2. Implement `ReadAdapter` (`search`, `details`, `slots`), `isError` + `structuredContent`/text JSON parsing, strict Zod normalization (`UNKNOWN` on missing/malformed), and safety gates (`T35–T39`: reject unknown tools/write tools, cross-origin redirects, `429 Retry-After`, `10s` timeout, one bounded `5xx` read retry).
3. Wire host-only `POST /occasions/:id/discovery/{search,details,slots}` and `POST /occasions/:id/evidence/batch`, plus `U06` & `U07` screens with explicit mode/limitation labels ("rough cost-for-two", "inventory does not confirm group seating").
4. Document actual MCP authorization status (stub vs authorized runtime `tools/list` smoke) in `docs/MCP_RUNTIME_EVIDENCE.md`.
### Acceptance
`T35–T39` pass: stub `initialize`/`tools/list`/read calls work with exact 3 tool names; schema drift/malformed/timeout/`401`/`403`/`429`/`5xx`/malicious HTML/redirect all handled safely; no automatic fanout or external writes; source labels accurate everywhere. Commit `feat: integrate read-only Dineout contract adapter`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
