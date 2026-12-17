# Security, reliability, privacy and test plan
## Threat model
Assets: private budgets/meal/time restrictions, identity tokens, consent, party evidence, Swiggy OAuth (if authorised), synthetic vs real provenance, competition confidentiality. Actors: curious host/member, guessed link, outsider, malicious provider text, concurrent edits, compromised dependency, operator error. Trust boundaries: browser->server, auth/DAL->DB, adapter->provider, separate research store. Prototype no public internet by default; do not claim formal privacy or certification.

| Threat | Controls | Verification |
|---|---|---|
| IDOR / host tries member id | object-level active membership in every DAL query; own-only private DTO, no generic list of private members | cross-context GET/PUT fuzz |
| Invite theft/replay | 256-bit random token, hashed storage, TTL, revoke, transactional single use; share one-to-one; fragment then POST and clear, no referrer or logs | duplicate/revoked/expired race |
| CSRF/session fix | HttpOnly secure SameSite host cookie; rotate on redeem; exact Origin and synchronizer CSRF header; no permissive CORS | cross-origin requests fail |
| Budget inference | fixed shortlist, ≤3 solve batches/event, >=60s new batch cooldown, no exact fit/approval counts or scores, generic reasons; no host custom thresholds | repeated query test; residual inference disclosure |
| DB compromise | AES-256-GCM private input/assignment with per-record unique random IV and AAD; secret outside DB/commit; hash token/CSRF; local encrypted disk; no backups of actual budgets | decrypt own only; tamper rejection, key validation |
| Stale / concurrent consent | rev/plan binding, row-level lock, expiry, reapproval, no approvals on conditional plans | two browser sessions / concurrent transaction |
| Double booking or surprise | NO provider mutations in code/allowlist, local SIM receipt idempotent; no fake booking ID | dependency search + runtime intercepted requests |
| Provider prompt injection | validate schema, text inert escaped, no instructions/HTML; no arbitrary URLs or external LLM | hostile string fixture, CSP |
| MCP token exfil/redirect | official patched SDK, allowlisted endpoints/redirect origins; no cross-origin redirects, no tokens in logs, provider host task only | mock 3xx to evil origin, expect deny; no live token test without permission |
| Unauthorised live mode | config default fixture; live/staging behind explicit owner authorisation, session-specific OAuth, no shared credentials, no mode switch fallback | no creds -> disabled |
| Price/party safety | hard UNKNOWN/FAIL, no price guarantee, user-confirmed deadlines, allergen unknown abstain | golden cases |
| Logging / tracking | no raw request bodies, no user IDs/budgets or provider data in analytics, redacted request IDs, no third-party scripts | inspect logs/network |
| Denial of service | body limits <=16KiB normal JSON, input length/array limits, server-side caps per actor/event, 10s reads, cleanup | oversized body 413, local 429 |
| Research leakage | separate anonymous forms, no linkage with app/Swiggy, minimal retained summary; suppress cells <5 | inspect blank templates, consent audit |
| Public disclosure | private repo/recording, approval and access check before submission, no public share | release checklist |

Secrets: DATA_ENCRYPTION_KEY 32-byte random base64, PLAN_HMAC_KEY separate 32-byte, DB credentials, optional approved OAuth config; never NEXT_PUBLIC_, never print. Validate on startup, reject reused/invalid keys; key IDs support rotation later, old keys protected until deletion. Local dev can use random ephemeral demo keys only if expected restart loss; production requires managed stable secret. AAD include occasion/member/version and context (private input vs assignment); reject tampered ciphertext. Hash invite/session with SHA-256 of high-entropy secret; compare timing-safe. Do not log URL tokens; invite via fragment, server receives POST secret, no GET query. CSP frame-ancestors none, restrictive default/script policy compatible with Next nonce, no unsafe HTML; Referrer-Policy no-referrer, Cache-Control no-store; HTTPS/HSTS for approved deployment; input escaping and parameterised queries. Only local fixture DB credentials loopback. Research notes not committed.
 
Retention: event/inputs expire min(creation+24h,start+2h), cleanup every 15min plus synchronous checks. Delete own input/assignment and dependent approval when leave/deletion and supersede plan; delete event/receipt/session on close/expiry; in-memory provider snapshot task TTL ≤15min and connection closed; do not persist derived provider data, honor Swiggy deletion. Synthetic seeds can persist separately no real data; de-identified research raw max 30d; aggregate only separately consented. For approved production, obtain appropriate privacy/legal review/DPA, residency, data-subject rights, incident response; not claiming compliance. [Swiggy data terms](https://mcp.swiggy.com/builders/docs/operate/data-and-compliance/) immediate task only; other uses require consent+DPA. 
 
## Test catalogue (planned, not executed for application)
| Test IDs | Type | Cases/expected |
|---|---|---|
| T01 | unit/API | valid creation; invalid sizes/date/mode/permissions; timezone offset |
| T02 | integration | two distinct invites, race same token, expiry/revoke, target size locks |
| T03 | unit/prop | money exact boundary 23900 <= cap, one paise over, unknown tax, negative/overflow, transport, no hidden fee |
| T04 | solver/prop | time boundary, outbound too early, missing window/route, unpermitted outing, no capacity/slot, paid unsupported, expired fact |
| T05 | solver | restrictions unknown, suitable meal required, no feasible group, no silent subset; deterministic minimal-change then least misery |
| T06 | integration | freeze blocks incomplete roster, member edit increments rev; delete/withdraw changes |
| T07 | integration | unanimous accepts same version; declined/expired blocks, duplicate own accept safe, stale 409 |
| T08 | integration/concurrency | simultaneous accept + input/price change; serializes, old consent never becomes ready |
| T09 | integration | simulated receipt requires READY_SIM + current; double-submit idempotent, conflicting key 409, superseded receipt |
| T10 | API security | unrelated session, host attempts reading own-other IDs/role escalation, no private property in group DTO; CSRF, origin, token replay |
| T11 | adapter unit | SDK mocked isError/empty structuredContent/envelope shape/schema drift; 401/403/429/5xx timeout; no automatic fanout; no writes |
| T12 | e2e | six-member fixture (2+ isolated real browser contexts with other members seeded only as demo), actual six consenting role sessions end-to-end, price change and repair, local receipt |
| T13 | e2e/accessibility | 360/390/768/1440, keyboard, focus, labels, reduced motion, contrast, no overflow, visible evidence on every page |
| T14 | integration | DB restart fixture state, expiry cleanup, purge, deletion, no provider data retention |
| T15 | security/privacy | logs/redaction, CSP/XSS, cross-origin redirect rejection on mock, dependency audit, fixed shortlist caps, request body cap |
| T16 | performance | seeded 30×7×12×20, solver p95 500ms target; fixture route p95 1s; measured hardware |
| T17 | research | independent concept task pair criteria and no fabricated results |
| T18 | release | clean clone + compose start, seed, private recording backup, no actual external mutation |

Vitest pure tests and fast-check generators with seed; property: all returned PASS implies every known mandatory component and valid bounds, each active member assigned exactly once; monotonic budget increases cannot remove feasibility for unchanged inputs/options, not necessarily rank; reorder inputs no change; stale always invalid. SQL integration test real errors and concurrency (transaction isolation). Playwright separate contexts per role, not shared cookies; use controlled clocks/fixtures, no live provider calls. E2E run in CI with local container, screenshots private. Test fail means don't assert verified. Quality gate: all P0 tests pass, no open critical/high exploitable issue, no raw/private exposure, no real booking, private backup. NFR targets compare measured numbers only.
 
## Reliability and recovery
One application instance + Postgres; DB health, read-only readiness, graceful shutdown, no unbounded retries, provider session memory lost on restart -> reconfirm. Local fixture restart restores DB; last simulated receipt is history, superseded if facts changed. On solve no option show unresolved; stale data disable CTA; provider error display explicit mode and "check again" only authorised. Local 429 honor delay; provider 429 Retry-After. Polling visibility and backoff no provider calls. No queue/outbox needed because no external writes, only local transaction. If future real transaction, design separately with mutation human approval, durable uncertain outcome and native resolution; never call blindly. Runbook: pause app for privacy incident, revoke sessions, purge affected data, assess and inform appropriate stakeholders per review; never silently hide failures.
