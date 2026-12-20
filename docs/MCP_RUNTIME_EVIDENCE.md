# MCP Runtime Evidence (Read-Only Dineout Allowlist)

## Mode Isolation
- **Default mode:** `FIXTURE` (local synthetic data via `src/adapters/mcp/fixtureAdapter.ts` and `scripts/mcp-stub.ts` on `127.0.0.1:8787`).
- **Live discovery mode:** Read-only via `src/adapters/mcp/swiggyClient.ts`; disabled unless `SWIGGY_MCP_URL` and `SWIGGY_MCP_ACCESS_TOKEN` are configured.
- **No external writes:** Booking, cart, payment, and status mutations are blocked.

## Allowed Read-Only Tools (`DINEOUT_READ_ALLOWLIST`)
1. `search_restaurants_dineout`
2. `get_restaurant_details`
3. `get_available_slots`

Any tool outside this 3-tool set (including `get_addresses`, `search_restaurants`, `book_table`, and `place_order`) is rejected by `assertReadToolAllowed`.

## Safety & Protocol Controls
- `redirect: "error"` on outbound MCP JSON-RPC requests (`3xx` → `MCP_REDIRECT_BLOCKED`).
- HTTP status mapping via `classifyMcpHttpStatus`: `401` (`MCP_REAUTH_REQUIRED`), `403` (`MCP_DISABLED`), `429` (`MCP_RATE_LIMITED` + `Retry-After`), `5xx` (`MCP_UPSTREAM_ERROR`).
- Payload filtering via `normalizeMcpResponse`: rejects top-level and nested `isError: true`, `<script|html|iframe>`, `javascript:`, inline event handlers (`on*=`), and prompt-injection directives.
- Schema drift protection via `computeToolSchemaHash` (canonical sorted-key SHA-256) and `assertToolSchemaStable` (`MCP_SCHEMA_DRIFT`).
- Host-only discovery routes (`POST /api/v1/occasions/:id/discovery/{search,details,slots}`) enforce `role === "HOST"` (`403 FORBIDDEN`) and explicitly return `capacityConfirmed: false` so free slots are never mistaken for confirmed group seating.
