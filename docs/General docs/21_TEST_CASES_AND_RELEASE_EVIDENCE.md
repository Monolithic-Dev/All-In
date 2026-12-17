# Test catalogue and evidence plan
Tests below are required implementation tests, not results. Existing verification/ reference tests are independent synthetic arithmetic only. Use Vitest, integration tests against real PostgreSQL test DB, Playwright isolated contexts, MCP fake server. Every test ID maps to requirement and evidence in phase handoff; no test passes merely from mock assertions if intended integration.

| ID | Level | Setup/action | Expected assertion |
|---|---|---|---|
| T01 | unit | create size 1,13; valid 2 and 12 | reject bounds, exact valid |
| T02 | integration | create approved adult host | event rev1, one host member, cookie; no raw token |
| T03 | integration | create/redeem missing adult, false context | 422, no rows |
| T04 | integration | two simultaneous redeem same invite | exactly one succeeds; one roster increment |
| T05 | integration | POST/PUT/DELETE with foreign/missing Origin or CSRF | 403; no state mutation |
| T06 | browser | invite exchange via fragment, inspect network/history | secret not URL request/referer; fragment erased |
| T07 | integration | A requests B occasion or plan | generic 404; no private data |
| T08 | integration | participant calls freeze/discovery/receipt | denied; actor cannot be supplied |
| T09 | integration | inspect all shared DTOs/logs using sentinel cap/text | no private sentinel or input/approval count |
| T10 | browser | logout then back/refresh in context; storage inspect | no private values available, no persistence |
| T11 | integration | concurrent roster joins exceed target | active count <= target; exact rev |
| T12 | unit/integration | tamper ciphertext/tag or swap member | AEAD reject, no plaintext/log |
| T13 | integration | change assignment or HMAC illegally | no consent or receipt |
| T14 | integration | freeze with missing/private unconfirmed input | generic conflict, no actor info |
| T15 | integration | all confirmed exact target then freeze | READY_TO_PLAN rev++, roster locked |
| T16 | unit | shuffled facts and member order, fixed clock | same classifications, rank, IDs deterministically mapped |
| T17 | integration | repeated solve same snapshot | same handles, no extra quota |
| T18 | integration | new snapshot <60s then 4th distinct | 429/explicit cap; no reset on reopen |
| T19 | integration | 65 reads/min local limit; reset clock | 429 with Retry-After; no raw key |
| T20 | unit | U equals cap; +1 paise; unknown fee vs explicit zero | PASS/FAIL/UNKNOWN and correct integer sum |
| T21 | unit | expired/contested price, no capacity, paid deal | no PASS; no assumption from slot inventory |
| T22 | unit | exact departure/return boundaries; +1min, route max | equality passes, late fails |
| T23 | unit | permission false, unknown diet, complete meal false | FAIL/UNKNOWN/FAIL as applicable, no recommendation |
| T24 | integration | propose then edit input/price; race accept | stale rejected, rev supersedes, approvals invalidated |
| T25 | integration | invalid candidate cross event or altered rev | reject, no plan |
| T26 | integration | accept with validUntil now or passed; GET status | STALE effective; no new receipt |
| T27 | multi-browser | accept by five of six; sixth declines; re-propose | generic waiting then unresolved, no count/identity; all reapprove |
| T28 | integration | receipt before unanimity or as member | 409/403; zero receipts |
| T29 | integration | two simultaneous exact keys and concurrent different key | one receipt per plan; replay same ID |
| T30 | integration | same key altered request; superseded receipt retry | 409 mismatch; exact old retry only safe superseded receipt |
| T31 | integration | member withdrawal with active plan | input/assignment/approval removed, revoked session, invalidated plan |
| T32 | integration | expire/close and run purge twice | rows gone, no cross-event deletion, no stale session |
| T33 | browser | inspect host DOM/network/sessionStorage on six roles | no other values or counts, no provider payload |
| T34 | browser | full reference A then B journey, six contexts | original, A, price change, B reapproval, SIM once |
| T35 | adapter | stub tools/list and read calls | only three allowlisted names; explicit action one call |
| T36 | adapter | schema drift, malformed output, isError | disabled/UNKNOWN, no fallback masquerade |
| T37 | adapter | 401,403,429,timeout,5xx | correct retries/reauth and no write, abort |
| T38 | adapter | malicious HTML/instruction text in provider | plain text/strict validation, no execution |
| T39 | browser | no live credentials, fixture toggle attempt | canonical flow works; mode immutable |
| T40 | browser | keyboard and reduced motion, zoom/screenshots | usable focus, no clipping, accessibility findings recorded |
| T41 | performance | 210 pairs×12×20 fixtures, repeat 30 after warmup | measured median/p95 with machine, no violations; target p95 150ms |
| T42 | integration | DB unavailable/migration stale | readiness unhealthy; safe errors, no secrets |
| T43 | integration | server restart while solve pending | no duplicate side effects, expired run safe |
| T44 | browser | network interruption on receipt, exact retry/refresh | same receipt via GET/idempotency not new |
| T45 | integration | fixture CLI A price change | synthetic new batch, rev when selected, no live DB operation |
| T46 | contract | each response against JSON schema, required/extra fields | strict match, allowlisted DTO only |
| T47 | automation | fresh clone setup, migrate seed/run | reproducible README, no committed keys |
| T48 | validation | source labels all screens and recording | no unqualified actual availability/price/order claim |
| T49 | integration | bootstrap with existing other context | reject until logout; no accidental session overwrite |
| T50 | integration | stale candidate solve concurrently evidence/roster edit | discard result, no proposal handle reuse |

## Test design
Freeze clock dependency injection for time; generate boundary cases (not arbitrary fake real data). Test parallel DB transactions through distinct connections and ensure cleanup. Use isolated test schema/database names with explicit test-only guard; fixture seeds deterministic logical IDs. Store Playwright traces only synthetic contexts; scrub tokens and request contents or disable traces for private tests. Property tests fixed seed reported; check monotonic price feasibility in same known evidence not mixed UNKNOWN. Coverage target domain critical branches 90% and all I01–I20 mapped; do not game coverage, list uncovered. Avoid mocks for database uniqueness, concurrency or encryption.

## Acceptance gates
G0 clean setup/lint/typecheck + migration. G1 minimal vertical slice authentic independent contexts, one safe simulated receipt. G2 T04–13,19,31–33,49 security/privacy. G3 T14–30,43,45,50 deterministic planning and repair. G4 T35–39 verified fixture adapter and honest live blocker. G5 T34,40,44,48 premium flow and browser QA. G6 actual fieldwork status, economics scenario math and source review. G7 T47 and full regression, video/PDF truthful. Zero critical/high auth/privacy/integrity issues, zero unapproved provider writes. Production readiness separate, no certification. Record each test command, date/time, commit, environment, expected/observed, evidence location, pass/fail/blocked, owner. Don't silently omit failed/blocked tests. Any P0 failure -> no submission claim of feature; fix, retest or remove from demo only if safe and rubric impact disclosed.
