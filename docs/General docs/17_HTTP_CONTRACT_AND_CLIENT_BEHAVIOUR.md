# HTTP contract and client integration
Version 2.1 design. Read docs07,15,16 and contracts/openapi.json together. This is the AllIn API, not a Swiggy API. No endpoints here are deployed yet.

## Implementation pattern
Use Node runtime for database and cryptography. Route handlers use strict Zod schemas, not TypeScript type assertions. Parse content length (64 KiB maximum JSON; 8 KiB for bootstrap/redeem); disallow duplicate or unexpected fields, non-finite numbers, malformed UUIDs, missing ISO offsets. All requests get random requestId, application/json; charset=utf-8 and Cache-Control: no-store. No user input in error strings. Never cache authenticated HTML or API results at CDN. Reject unexpected Origin on writes (including DELETE), reject missing CSRF except bootstrap. Verify auth before returning a resource's existence. Select DB fields explicitly, do not spread ORM objects into DTOs. Validate response with strict allowlist before serialization; encoding failure = generic 500. Never return HTTP 200 with embedded failure.

| Error code | Status | Client action |
|---|---:|---|
| BAD_REQUEST | 400 | Fix input format; never retry automatically |
| AUTH_REQUIRED | 401 | Show expired session sign-in/join, purge private query cache |
| ACCESS_DENIED | 403 | No retry, remove role-specific control |
| NOT_FOUND | 404 | Generic closed/invalid screen |
| CONFLICT | 409 | GET shared & own current revision; preserve unsent edit locally only, ask before resubmit |
| STALE_PLAN | 409 | Clear old approval/receipt action; navigate repair |
| IDEMPOTENCY_CONFLICT | 409 | Never reuse key with different body |
| EXPIRED | 410 | Stop polling, clear memory, redirect closed |
| TOO_LARGE | 413 | Reduce body; not retry |
| INVALID_INPUT | 422 | Show field-safe local validation; generic server error |
| NEEDS_EVIDENCE | 422 | Ask host to validate evidence, not pretend success |
| RATE_LIMITED | 429 | Use Retry-After; countdown, manual retry |
| PROVIDER_UNAVAILABLE | 503 | Explicit disabled mode; no fake live data |
| INTERNAL_ERROR | 500 | Show requestId and retry control, no stack |

## DTO and validation details
- UUID identifiers opaque; rev positive safe integer. All timestamps ISO8601 explicit offset, normalized UTC on server and returned UTC. User local day Asia/Kolkata, exact minute boundaries. Server rejects invalid calendar dates and reversed windows; proposed start in next seven days for fixture. Original intent optionally previous original slot on same date; no inferred campus permission.
- Create title <=80, areaLabel <=80, originalLabel <=80 (optional); no address, roll number, phone, email. Strings trimmed, normalized NFC, escaped in render; retain only minimal text. No HTML or arbitrary external URL in labels. Adult/approved context affirmative.
- private input: budgetPaise 0..1000000; acceptedMealTypes array unique 1..5: VEGETARIAN, VEGAN, EGG, NON_VEGETARIAN, ANY_COMPLETE; restrictions 0..5: VEGETARIAN_ONLY, VEGAN_ONLY, NO_EGG, NO_NUTS, OTHER_UNVERIFIED; no medical diagnosis. ANY_COMPLETE does not bypass restrictions. Unknown restrictions require exact permitted evidence before PASS. preferredTags ranked, unique <=5, controlled vocabulary SOUTH_INDIAN, NORTH_INDIAN, CHINESE, CONTINENTAL, SNACKS, BEVERAGES, OTHER. Tags never override complete meal. Durations 0..240 integer minutes; returnBy optional within own time window; transportUpperPaise 0..1000000. Cost subcomponents checked with bounded integer arithmetic. Within 24h same IST date, no reverse window.
- GET shared is strictly shared metadata: occasionId, title, areaLabel, state, mode, rev, rosterSize, targetSize, startAt, originalLabel/originalStart nullable, expiresAt. No actor identity or constraint/status/approval counts.
- GET me returns memberId, role, csrf, expectedRev, own input or null, own current decision or null. Own session only. CSRF secret may be derived server-side from cookie and server secret (hash compare), never from predictable IDs. Separate clients cannot switch identity.
- Search, details and availability output scope: handle only, visible label, roughCostForTwoPaise nullable, currency INR, expiry/source, limitations. Slots list open/unknown/unavailable, never party capacity claim. No provider raw response. Fixture endpoints follow same normalized shape. Live discovery only explicitly authorised host session, not group evidence.
- Evidence batch accepts bounded fixture reference(s) validated against registered dataset; unknown IDs 422; mode server-specified, no user-submitted facts. Fact batch expiry min of relevant evidence TTL and event expiry; no data leakage from missing evidence.
- Solve returns state + candidates [{candidateId,venueLabel,startAt,sourceMode,changeLabel,validUntil}]; no ranking scores, caps, assignments or acceptance counts. A run with no candidates returns 200 with generic status, not an HTTP failure. Candidate handle opaque scoped event/rev/batch; shortlist at most three.
- Proposal returns planId/rev/validUntil/state; GET own proposal returns null or own labeled breakdown (meal, tax, fee, travel, booking, total upper), estimated departure/return and own cap; private evidence refs labels only. No whole raw plan.
- SimReceipt returns receiptId local UUID, reference SIM-... , mode FIXTURE, simulated=true, superseded, venueLabel, startAt, createdAt; not an order ID. GET receipt null if not made, historical most recent safe receipt if superseded. No amount. On receipt replay same key with exact original JSON mapped to canonical digest, stable reference; key mismatch conflict.

## Client request lifecycle
1. Instantiate one same-origin typed API client. Get own session on initial route; store only own CSRF and input in in-memory query cache; no localStorage/sessionStorage persistence of private values. Use fetch credentials same-origin, abort on navigation.
2. Mutations carry expectedRev from most recent authoritative GET; CSRF header; do not optimistically advance state. Only receipt uses Idempotency-Key random UUID retained in memory for that action retry. No automatic retry of mutations except explicit exact-key receipt recovery.
3. Use visible, focused page polling shared status at 3s interval (target), back off on error up to 15s; stop on hidden tab, expiry/closed or logout. Focus revalidation; shared response never overwrites unsaved own edits. On different rev disable pending plan actions until reviewed.
4. On shared transition READY_SIM show host simulate control only after re-fetch own role/current plan. Recheck server always. Own accept gets own status and shared state, not count; host may see final unanimous state.
5. Invite copy link includes secret in fragment, not path/query; exchange via POST only, remove fragment with history.replaceState immediately after reading. No external scripts/referrers. Invite creation copies one link once; reload may need host create another and revoke old.
6. On 401/403/404/410 clear queries, forms, transient candidate handles, receipt action key. Disable browser back cache by no-store and revalidation on pageshow. Browser close/exit revokes or expiry; network errors do not promise deletion.
7. Use no-store and CSRF checks for all role-scoped SSR routes. Read-only HTTP tests use six independent Playwright contexts; host and participant never share provider login.

## Service-to-HTTP mapping
Route -> parse -> auth/role -> service command with actor context -> event lock and revision/expiry -> domain transition -> allowlisted mapper -> response. Error mapper catches typed domain errors only; unknown exceptions log category/requestId not payload. Database unavailable readiness false, status 503 or generic 500. Healthz process liveness; readyz dependency + migration readiness, no schema/version secrets. Can be root paths rather than /api/v1. Review actual OpenAPI versus route handlers on every contract change.

## Limits
Per session read 60/min, writes 20/min, bootstrap per IP 5/min, invite 10/min/event, solve 3 distinct snapshots per event >=60s apart, discovery local 10/min/host explicit actions; all illustrative conservative application limits, not provider limits. Production distributed limiter required; local single node in-memory counters are an acceptable prototype with documented restart behavior. Return 429 no private inferences. No general admin API or endpoint to read the whole plan.
