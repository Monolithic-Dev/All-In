# Persistence, privacy, cryptography and security operations
Companion to docs06,10,15,16 and SQL design reference. Not an executed migration or security certification.

## Database implementation
Use PostgreSQL in Docker Compose for development, Drizzle migrations checked in. Create UUIDs with crypto.randomUUID server-side. Pool bounded (e.g. 5 connections local, 10 demo; adjust after benchmark). Use parameterized Drizzle queries; no dynamic SQL interpolation except fixed validated query shape. DB owner migrates, app service role SELECT/INSERT/UPDATE/DELETE only; separate development/test databases. All access by composite event/actor scope. Transactions lock occasion first then subordinate rows sorted UUID; never acquire event locks in random order. Lock timeout target 2s and statement timeout 5s; fail gracefully and allow explicit retry. No network/LLM call while lock held.

Migrations ordered:
1. event, member, invite, session tables; scope FKs and unique active host.
2. encrypted inputs and fact batches; no plaintext private fields.
3. solve_run, plan, assignment, approval and receipt; deferred event pointers.
4. idempotency, indexes, checks and housekeeping. Test empty migrate, upgrade from previous phase seeded fixture, and isolated down/restore policy. Never run destructive resets outside explicit local fixture DB.
5. Check invariants in service+DB; lock count and confirmation because SQL CHECK cannot safely reason across rows. Reject current_plan from other event and advance revisions under transaction.

## Encryption and tokens
- Random 32-byte session/invite/CSRF secrets using cryptographic RNG, base64url encoding; DB hashes bytes SHA-256 (random tokens) or keyed HMAC for contextual digests. Compare fixed size with timing-safe check. Invite token only in fragment, store digest and expiration, redeem and create session atomically; no plaintext DB.
- Separate 256-bit keys ALLIN_DATA_KEY, ALLIN_PLAN_HMAC_KEY, ALLIN_CSRF_KEY; dev/test generate via cryptographic RNG, set secret file/read environment never commit. AES-256-GCM random 12-byte nonce per encryption, 16-byte tag. AAD canonical UTF-8 (domain type, occasion UUID, member UUID, version, plan UUID where applicable). Do not reuse nonce/key; bind purpose and record identity; on tamper reject without printing plaintext. Store keyId alongside ciphertext. Keyring supports current/previous only under maintenance process; no unaudited rotation. Avoid unnecessary decryption; solver decrypts transiently in server process only.
- Session bearer cookie __Host-allin_session HTTPS path=/ no domain, Secure and HttpOnly SameSite=Lax; local HTTP separate name allowed for developer. Session expiry <= event expiry; no sliding extension past event. Revoke session on withdrawal/logout/close; purge during event expiry. Reject bootstrap over unrelated active session until logout. CSRF derived HMAC(session raw token + context), delivered to own session response; compare header timely; Origin exact configured origin.
- Plan HMAC canonical deterministic JSON sorted keys and arrays by stable ID; includes eventId/roster/inputVersions, exact selected facts/batch, assignments and validity, planId, rev, solverVersion. HMAC not exposed. Recompute/verify before consent and local receipt; mismatch fail closed. No raw private data persisted in idempotency. Store keyed digest canonical request, hashed key and local receipt ID, unique actor+action+key. Idempotency result expires with event.

## Threat cases and controls
| Threat | Control | Proof required |
|---|---|---|
| Guess event/member/plan IDs | scope DAL join, no direct client memberId, 404 | T07/T08 cross-event/context |
| Host budget probing | no shared prices/counts, 3 distinct snapshots/cooldown, no arbitrary overrides | T17/T18 exact replay/quota |
| Replay invite | hash, one-use under event lock, expiry and roster cap | T04 simultaneous redemption |
| CSRF / link leakage | Origin+CSRF, fragment, Referrer-Policy no-referrer | T05/T06 |
| Old plan acceptance during update | expectedRev, locked event, validate fact expiry and HMAC | T24/T26 |
| Tampered DB ciphertext / plan | AEAD scoped AAD, HMAC, deny | T12/T13 |
| Duplicate receipt | unique plan, idempotency key, transaction | T28–30 |
| Prompt injection / malicious provider text | strict shape, render plain text, no executable provider text, tool allowlist | T35–38 |
| Secrets in logs or browser | allowlisted telemetry, no-store, no analytics/private cache | T09/T10/T33 |
| Rate abuse / enumeration | local throttles, generic errors, caps and TTL | T18/T19 |
| Data retained after exit | scope purge cascade, cleanup lock, backup policy | T31/T32 |
| Small group inference | warn, no identity/count, consent and voluntary abstention | usability + adversarial review |
| Real-world outing risk | no policy circumvention, self-affirmed permitted context only, no navigation guarantee | T23 |

## Operational privacy runbook
Every 15min schedule cleanup in single process or external cron invoking private script, event lock, expire/purge event rows (idempotent). If expiry check fails, endpoint denies before job runs. No backup restoration into live mode with expired rows. For prototype, prefer no persistent backup of private values; export synthetic seed only, backup encrypted DB if explicitly necessary with 24h expiry and documented deletion, not guarantee instantaneous forensic erasure of disk/WAL. Research data separate directory/consent, no product join linkage. Never store identity labels or LLM prompts with private fields. Log {requestId, method, routeTemplate, statusClass, durationBucket, mode, errorCategory}; avoid path/query/headers, raw IDs or own values. Metrics aggregate over time, no small-group analytics.
 
## Production prerequisites (not satisfied by prototype)
Identity/recovery review, age policy, partner approval, institution consultation, retention/DPA review with legal/security, penetration test, centralized rate limits and secret manager, encrypted backups with retention/restore, access audit and privacy rights process, alert ownership and incident response drills. Authenticated MCP runtime contract and partner terms separately verified. Disable live collaborative mode until explicit permission; no real reservation/payment. Never certify compliance, anonymity or reliability purely from this spec.
