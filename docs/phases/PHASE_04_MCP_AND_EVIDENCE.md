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
### Files and interfaces
`adapters/mcp/{client,oauth,allowlist,normalize,errors,session-store}.ts`, `evidence/application/{search,details,slots,create-batch}.ts`, `scripts/mcp-stub.ts`, `tests/contract/mcp/`, discovery/evidence pages. `ReadAdapter.search(query,location)`, `.details(scopedResultId)`, `.slots(scopedResultId,date)`; `NormalizedDiscovery` with mode, provenance, observedAt, expiry and unknown fields. Only exact documented tool names in doc07. No arbitrary tool proxy.
### Tasks
1. Inspect official SDK release/advisories, pin patched version and actual imports; local protocol stub with three documented read tools, synthetic fixtures, initialize/list/call. Test transport and pagination if supported. Runtime schema discovery; reject missing required tools, never guess args. Stub explicitly not Swiggy.
2. Search `search_restaurants_dineout` query + lat/long, limit <=30; details `get_restaurant_details` selected restaurantId and prior coordinates; slots `get_available_slots` selected restaurantId/date/coordinates, explicit user action. No guestCount on slots, no inferred capacity, no automatic fanout. CostForTwo rough only, menu images not structured prices, free slot not free meal. Parse isError first, validate structuredContent or documented text JSON envelope, unknown on missing, safe plain error. Scope IDs to host session, no raw body persistence. Evidence batches fixture/permitted manual only; live host-only memory, TTL <=15min/provider expiry, disconnect/restart invalidates. Do not mix modes or send private member data.
3. OAuth only if authorised registered developer and redirect approved; official SDK PKCE/state, exact origin allowlist, no arbitrary redirects, host user session, memory-only credentials, no token logs. Timeout 10s, 401 reauth, 403 denied, 429 Retry-After, 5xx explicit retry, no blind retry. No booking/payment/cancellation tool. Native handoff independent user action only. Optional local parser confirmed fields after core, no external LLM dependency.
### Acceptance
T11/T04/T15: stub initialize/list/call; malformed/missing schema, isError, empty response, timeout, 401/403/429/5xx, malicious text/redirect, wrong result scope, no writes/fanout. UI labels source, rough price, unknown capacity, disconnected; fixture core unaffected. If authorised run one selected read sequence and record redacted status only; otherwise report not executed. Commit `feat: integrate read-only Dineout contract adapter`.

## Stop condition
Return the actual handoff report and stop before starting the next phase. If a gate fails, fix it or document the blocker; do not silently waive it.
