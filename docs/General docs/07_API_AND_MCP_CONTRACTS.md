# Internal API and Swiggy MCP contracts
**Normative API design v1 (not implemented).** Only internal paths below are proposed, not Swiggy REST endpoints. Route handlers under /api/v1; strict schemas, content-type JSON, cookie auth, origin/CSRF, no-store, server requestId. Return success {data,requestId}, error {error:{code,message},requestId}, no user input echo. 401 missing auth; 403 not authorised (404 for other occasion object); 409 stale/state/duplicate key conflict; 410 expired; 422 invalid/unknown required evidence; 429 local rate limit with Retry-After; 503 provider unavailable; 500 generic.
 
## Internal endpoints
For bootstrap POST /occasions and redeem require verified Origin (allow configured exact origin; no cross-origin), rate cap, no authenticated CSRF token before session exists. All other POST/PATCH/DELETE require CSRF header with secret obtained in same-origin session response. Cookies HttpOnly SameSite=Lax Secure on HTTPS, host-only Path=/, no broad domain; localhost exception in dev only. Client never passes actorId. Role H host/M active member.
| Method/path | Role | Request (key fields) | Output/status |
|---|---|---|---|
| POST /occasions | adult bootstrap | title, areaLabel, targetSize, startAt ISO offset, originalLabel?, originalStart?, approvedContext, mode=FIXTURE | 201 occasionId, rev, csrf, session cookie |
| POST /occasions/:id/invites | H | expectedRev | 201 one-time invite link, expiresAt; does not change rev (not enrolment) |
| DELETE /occasions/:id/invites/:inviteId | H | expectedRev | 200 revoked; no roster effect |
| POST /invites/redeem | adult bootstrap | token, adultConsent=true | 201 session cookie, occasionId, own memberId, csrf, rev; enrolment bumps rev |
| GET /occasions/:id | H/M | none | shared title, time, state, rev, mode, roster size, expiry; no per-person status or amounts |
| GET /occasions/:id/me | H/M | none | own constraints & consent state, csrf, expectedRev; private only |
| PUT /occasions/:id/me | H/M | expectedRev, budgetPaise integer, acceptedMealTypes string[], restrictions enum[], preferredTags, windowStart/windowEnd, returnBy?, outboundUpperMin, returnUpperMin, transportUpperPaise, permitted bool, confirmed=true | 200 rev, own input; invalidates plans if changed |
| DELETE /occasions/:id/me | H/M | expectedRev | 204 own withdrawal/delete; host delete closes event |
| PATCH /occasions/:id | H | expectedRev, changed shared fields | 200 shared rev; material edit invalidates |
| POST /occasions/:id/freeze | H | expectedRev | 200 READY_TO_PLAN if count/inputs all valid; generic missing state else; no count of submissions |
| POST /occasions/:id/reopen | H | expectedRev | 200 COLLECTING; invalidate |
| POST /occasions/:id/discovery/search | H | expectedRev, query, area coordinates explicitly selected (fixture predetermined), page? | safe result IDs/rough costs/mode/provenance; provider mode host-only |
| POST /occasions/:id/discovery/details | H | expectedRev, resultId from prior scope | selected details and menu images info, not item price guarantee |
| POST /occasions/:id/discovery/slots | H | expectedRev, resultId selected, date | slots and paid/free terms; not confirmed party capacity |
| POST /occasions/:id/evidence/batch | H | expectedRev, selected fixture or permitted evidence refs | 201 immutable batchId, rev, expiry; server-validated records, no arbitrary uploaded prices called verified |
| POST /occasions/:id/solve | H | expectedRev, batchId | redacted candidateId/status/shared venue+time only; group generic unknown or unresolved; no budget/count or score; persist or hold opaque handles bound to snapshot |
| POST /occasions/:id/proposals | H | expectedRev, candidateId | 201 planId, rev, validUntil, shared state; recompute and check before store |
| GET /occasions/:id/proposal/me | H/M | none | own bundle, total bounds/evidence, shared venue/time, planId, rev, expiry; no others |
| POST /occasions/:id/proposals/:planId/decision | H/M | expectedRev, decision ACCEPT/DECLINE | 200 shared state + own decision; no counts |
| POST /occasions/:id/repair | H | expectedRev | 200 bounded review transition, no auto external calls |
| POST /occasions/:id/sim-receipt | H | expectedRev, planId, Idempotency-Key header | 201 or same prior 200 receipt, SIMULATED no booking, superseded flag |
| POST /occasions/:id/close | H | expectedRev | 204 purge private data/terminal |
| DELETE /session | H/M | none | 204 revoke session, no logout leakage |
| GET /healthz; GET /readyz | operator/local | none | liveness/readiness without secrets |
 
Fixture-only controlled price change demo via CLI or authenticated debug action explicitly limited to localhost NODE_ENV=development and fixture mode. Not generic endpoint in deployed app. Evidence batch may be created from vetted fixture file or developer-loaded permissioned manual data; arbitrary participant price input cannot be verified merchant price. Group evidence validity e.g. min(all relevant expiries,event expiry); route/budget accepted by individual. Never let client send candidate assignments/price/role/status. Implement strict DTO Zod and generate OpenAPI 3.1 once scaffolding, contract test OpenAPI vs route handlers. Session id not passed to MCP tool.

## Local DTO examples (fictional)
```json
{"data":{"occasionId":"demo-opaque-id","rev":4,"mode":"FIXTURE","state":"READY_TO_PLAN","title":"Saturday lunch","rosterSize":6,"expiresAt":"2026-12-19T09:00:00Z"},"requestId":"req-example"}
```
```json
{"data":{"planId":"plan-opaque","rev":5,"mode":"FIXTURE","venueLabel":"Bistro A (fictional)","ownMealLabel":"Complete lunch bundle","totalUpperPaise":23900,"currency":"INR","evidenceStatus":"SYNTHETIC_COMPLETE","validUntil":"2026-12-19T08:00:00Z","startAt":"2026-12-19T07:00:00Z"},"requestId":"req-example"}
```
Use actual UUIDs runtime, examples not live values.

## Official MCP verification (16 Dec 2026)
Sources in doc 14. Official index reports four servers/62 tools; Dineout 11 across 50+ Indian cities, POST https://mcp.swiggy.com/dineout over MCP Streamable HTTP, OAuth 2.1 PKCE. Swiggy documentation is not actual authenticated schema. Public Coimbatore catalogue displayed 488 listings this check (previous 487), not 488 bookable/student-price restaurants. Invite-based access; local stub permitted, staging seeded after allowlisted redirects, production approval after ≥48h green staging. Do not assume access can be obtained by deadline. No live execution in this turn; earlier DNS failure. No real booking or payment.

| Official tool | Inputs according to public docs | Output / policy |
|---|---|---|
| search_restaurants_dineout | query:string one term; latitude/longitude:number; optional entityType (locality/CUISINE/RESTAURANT_CATEGORY/ambience_tags), limit default10 max30, filters, sortKey, offset supplied by returned facets | restaurants ids/names/cuisines/rating/costForTwo/offers/deals, coordinates and paging. No bundle price guarantee. Explicit search |
| get_restaurant_details | restaurantId:string, latitude/longitude:number from previous search | nested restaurant details (timings, location, deals), amenities, menuImages; no guaranteed structured prices/ingredients. Explicit selected result |
| get_available_slots | restaurantId:string, date:string YYYY-MM-DD or epoch numeric string, latitude/longitude:number | up to 7 days slots, displayTime/reservationTime, availableInventory, deals with exact itemId/ticketId/slotId and free/paid/soldOut/bookingPrice. No guestCount input documented; inventory not party capacity. Check only on explicit availability action; switch date locally within returned range |
| book_table | restaurantId, slotId:number, itemId:string, reservationTime:number, guestCount:number, latitude/longitude; documented payment-dependent optional fields; see actual schema | Mutation, non-idempotent. Out of scope, never in allowlist. Paid deal flow separate |
| get_booking_status | orderId:string from actual booking | Out of scope, no fabricated booking id |
| render_restaurants_dineout | presentation helper, schema see docs | Not required; original UI |
| create_cart, get_payment_options, check_payment_status, confirm_order | See official refs | Excluded, transactional/payments |
| report_error | See official ref | Excluded unless explicit authorised support action; no raw data |

Read tool result: check isError first, if structuredContent meaningful validate relevant shape; if absent, official JSON envelope in text may have success/data, parse defensively; plain error not JSON. Tool-specific shape nested; don't assume generic one data wrapper, check exact actual schema. For search, preserve returned coordinates and restaurant id; never generate fake IDs. Slots only if selected restaurant and after explicit confirmation; zero/unknown/soldOut inventory -> unavailable/unknown. Free reservation != free meal. Paid deal terms visible but outside P0; unclear price/terms -> no approval. No cancellation, group booking locks, package creation, item-price lookup, travel engine, group splits in documented Dineout tools; do not invent. The 3 read tools support discovery, detail evidence and slots, not confirmation of party capacity/all-in bill. No automatic prefetch of details or slots across restaurants even if optimiser wants them. Offline fixture solver can enumerate; live candidate data acquired one at a time per explicit host action with preserved IDs.

## Adapter design
Local fixture adapter uses compatible normalized contract, returns synthetic IDs and explicit mode; optionally implement local MCP protocol stub exposing the three documented read names with synthetic responses so video can show real protocol wiring, not real Swiggy. Use official SDK tool discovery/list, pin patched release and review advisory (doc 05). Staging/live connect only with approved registered developer access and redirect. Backend-mediated host user's OAuth flow; SDK manages PKCE/metadata; store state/verifier short-lived and bind exact session, login not delegated to other members. No token passing, no host account pooling, no raw provider responses logged or persisted. Only approved origins and no cross-origin redirects. Task-specific request authorization in DAL separate from Swiggy scopes. Mode cannot be client-switched after create; new event for new mode, separate synthetic/real data. Stage seeded not actual. Provider data for immediate host task only unless explicit permission for sharing; no provider-derived analytics or LLM, no research scraping. 
```mermaid
sequenceDiagram
 participant H as Host
 participant A as Adapter Gate
 participant S as Swiggy approved session
 H->>A: search explicit query + area
 A->>S: search_restaurants_dineout
 S-->>A: scoped result
 H->>A: select restaurant
 A->>S: get_restaurant_details
 H->>A: check availability
 A->>S: get_available_slots
 S-->>A: slot/deal info
 A-->>H: evidence / limitations; manual native handoff
```
Failure rules: 401 authorised reauth via SDK, 403 deny disable, 429 respect Retry-After (exact caps unpublished), 5xx/timeout one bounded read retry with jitter only if user task active and no excessive calls; if failed show unknown, allow explicit new action. Missing tool/schema drift disable feature and explain; no silent fixture replacement. No provider mutations ever, no retries of them. Read-only feasibility smoke after approval: initialize/list, selected query, selected details, explicit selected date, close session. Record only tool presence/result status/latency, no raw personal/provider payload. No account credentials requested here. If pending access, localhost stub and explicit recorded mode; no claim external live.
