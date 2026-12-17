# Deployment, release, operation and production readiness
Demo architecture: private Next.js Node app + Postgres, explicit fixture data, no external writes. Build on local laptop; optional private HTTPS preview only with approval; public publishing is not required. No requirement for Kubernetes, queues, Redis, vector DB, external LLM or microservices in hackathon. Use pnpm lockfile, pinned tested Node/pnpm/Next/Drizzle versions in phase00; reverify advisories at implementation. Environment-specific validated config loaded server-only.

## Environment contract
| Variable | Scope / handling |
|---|---|
| DATABASE_URL | secret, separate dev/test/demo DBs, pool TLS for remote |
| APP_ORIGIN | exact approved origin (localhost dev), never wildcard |
| APP_MODE | fixture default, authorised staging/live discovery only from server config |
| ALLIN_DATA_KEY / ALLIN_PLAN_HMAC_KEY / ALLIN_CSRF_KEY | distinct 32-byte random keys, no default committed |
| ALLIN_KEY_ID | active keyring ID, nonsecret label |
| ENABLE_MCP_DISCOVERY | false default; explicit approval and runtime requirements |
| MCP_OAUTH_* | only registered client/redirect info if approved; no invented env values or bearer in repository |
| FIXTURE_RESET_ALLOWED | false default; only explicit local fixture DB guard |
| LOG_LEVEL | info, structured redacted |
| PORT | local service port |

Template .env.example blanks/placeholder-only, validate length instead of fallback key. Start fails if missing secrets or nonfixture unauthorized. Never use NEXT_PUBLIC_ on secrets. Pin Docker image versions and record hashes where practical. TLS terminates trusted reverse proxy; host-only cookie and APP_ORIGIN exact. No public health shows DB detail. Dev Compose binds PostgreSQL localhost; demo DB private network.

## Repo and CI
Private repo. Branch main protected (team review if platform supports), one PR per phase/safe vertical change, conventional commits e.g. feat(planning): add three-valued feasibility. pnpm install --frozen-lockfile, pnpm lint, pnpm typecheck, pnpm test, pnpm test:integration, pnpm build, pnpm test:e2e; scripts to create actual commands, don't assume scaffold defaults. CI runs Postgres service ephemeral, migrations fresh, fixtures; secret scan and dependency audit; production build and accessibility smoke. No actual provider credentials in CI, network disabled except explicit dependency downloads. Artifact retention for synthetic screenshots/traces only, access private. CI cannot certify legal or security compliance.

## Runbook
1. Confirm deadline/format and branch freeze. Review all phase acceptance labels. Backup permitted synthetic data only; private DB backup only under consent/retention decision.
2. On clean environment install pinned dependencies and run migration status, migrate, seed fixture (guard explicit DB name), verify health/ready, run tests.
3. Local run and six independent browser contexts; disable external provider, verify source banner, simulate original and repaired plan. Take recording from synthetic session. Test reconnect/read receipt and expiry.
4. If authorised private preview, use HTTPS, IP/password access as additional boundary, no real student data; deploy image/build after migration review, check ready and smoke. Never expose public debug or fixture seed route. DB separate from dev.
5. Rollback app to previous compatible commit/image; schema forward-compatible migration or restore only permitted backup, no blind down migration; if integrity unknown take app offline. Revocation/purge before end. Keep offline recording + screenshots + local start script.
6. Close all demo sessions/DB private data after presentation (fixture data can retain only synthetic). Document incident and any incomplete functionality.

## SLOs and operations (targets only)
Local read p95 <500ms; mutation p95 <1s excluding optional provider; pure solve p95 <150ms bounded; no misleading stale view on focus; app uptime desired during demo; actual benchmark and failure rates measured not assumed. Logs count request status/latency buckets and solver result class only; do not expose inferential metrics per occasion. Metric counters: requests_total by route template/status, duration_ms, db_ready, solve_duration_ms, expired_purge_count aggregated, provider_failure category if enabled. No budget or group IDs. Alert demo operator if DB readiness fails, repeated 5xx, purge fails, unauthorized tool attempt or data leak; no external telemetry unless approval. Recovery target 15min local demo, RPO synthetic reseed; production targets require agreement and restore drills.

## Incidents
Privacy disclosure: disable access immediately, revoke sessions/keys, isolate logs, retain only necessary redacted evidence, notify team/affected users as appropriate under policy, review obligations with authorised institution/partner. No forensics on student device without consent. Provider drift: disable real reads; never replace with fixture under same mode. DB inconsistency: stop mutations, lock review, recover from known good permitted backup or reset fixture. Expired data cleanup failures: stop new intake until fixed, keep deny reads. Document severity, timeline, affected scopes (not PII), mitigations, verification, follow-up.

## Cost and scale
Local stack marginal prototype compute near zero if existing laptops; optional hosting line items compute/DB/TLS/storage/day, no vendor quote; use actual calculator/receipt if chosen. Core economics from doc02 separate from IT cost. Single event cap 12, 210 candidate slots, max 3 distinct runs, 24h expiry, bounded pool; load test with synthetic simultaneous events and report. Future horizontally scale stateless web/API, shared rate limit and worker only if actual load demands; transactional outbox for approved notifications, never for hypothetical real reservations without new partner approval. Key custody, threat review, data residency, DPA, monitoring, DR, access audit, privacy rights, authenticated MCP readiness and validated campus policy required before production. No real group mode or marketplace integration promised.
