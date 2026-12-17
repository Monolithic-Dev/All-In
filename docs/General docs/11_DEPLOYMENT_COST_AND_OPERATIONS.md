# Deployment, operations, cost and implementation readiness
## Environment strategy
DEFAULT: local private fixture, PostgreSQL container, Next.js Node, no external calls. Run on both teammates' machines from clean clone. Staging/provider access optional after allowlisting; no production credentials/public deployment. A public site is not necessary (official asks video link). If need private remote prototype, seek Swiggy approval and review HTTPS, identity, India residency, data terms, DPA, provider approved redirect, access controls and secure secrets. Do not expose local tunnel automatically. Use local private recording in portal-approved accessible format, not public social media.
 
### Planned setup and scripts (implement Phase 00)
```bash
# verify pinned Node 24 LTS patched version, pnpm version from packageManager
pnpm install --frozen-lockfile
cp .env.example .env.local
# generate random development secrets securely; do not commit values
docker compose up -d db
pnpm db:migrate
pnpm db:seed:fixture
pnpm dev
# separately
pnpm lint && pnpm typecheck && pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
pnpm start
```
First scaffold generates lockfile, subsequent clone uses frozen lockfile. All names proposed, implement in package.json. Compose named volume, healthcheck, loopback 5432 (choose unused port). Development seed idempotent and isolated to fixture database; CLI reset destructive confirmation + env safety. Migrations explicitly apply with backups of synthetic DB only. API Node runtime, database transactions; no edge runtime for crypto/DB/MCP SDK. Health check /healthz no sensitive info, /readyz DB reachable. 
| Config | Default |
|---|---|
| APP_ORIGIN | http://localhost:3000 local; exact https only approved remote |
| DATABASE_URL | local Postgres, secrets not committed |
| DATA_ENCRYPTION_KEY / PLAN_HMAC_KEY | separate generated keys, validate format; no examples with real secret |
| ALLIN_MODE | FIXTURE; no switch by request; STAGING/LIVE only authorised environment |
| ALLOW_PROVIDER_READ | false by default; explicit approval + config, write never |
| MCP origin | documented https://mcp.swiggy.com/dineout or approved staging exact URL; no arbitrary input |
| APP_TZ | Asia/Kolkata display; UTC DB |
| ENABLE_FIXTURE_DEMO_CONTROLS | false except localhost dev fixture, CLI preferred |
| LOG_LEVEL | info redacted; no debugging provider bodies |
 
## Delivery with two lanes (proposed dates, IST)
Dec16 evening/Dec17: A scaffold + four-hour vertical slice, B survey/interviews/merchant evidence and eligibility confirmation. Dec17–18: A/B split privacy/concurrency and planner/recovery UX; each review other's PR. Dec19: read adapter/stub and controlled test tasks; if access blocked use labelled fixture, no schedule risk. Dec20: feature freeze, test full journey, aggregate actual research, economics and draft slides. Dec21: private video, rehearsal, independent regression/backup. Dec22: submit early after portal deadline confirmation; no deadline dependent live demo. Estimated 30–40 person-hours product, excluding fieldwork and presentation; use gates not rigid estimate.
 
## Cost (not measured)
| Item | Demo target INR | Note |
|---|---:|---|
| Local Next/Postgres/solver/tests | 0 | Existing laptop, open source |
| Optional local protocol stub | 0 | No paid MCP account required for stub; actual access invite-based |
| Private research questionnaire, own consented notes | 0–300 | No reward contingent on response |
| Approved travel/restaurant fact collection | 0–600 | Optional; no purchase required, respect rules |
| Contingency | 0–600 | Total upper budget 1500 excluding existing labour/device/internet |
| Production cloud, support, merchant ops | TBD | Not quoted; validate partner contracts, traffic, region, compliance, billing |
 
No paid LLM, maps, vector DB or domain required. Future cost model sessions/day × read calls/task × actual partner rate + compute + DB + support + evidence ops. Do not guess Swiggy cost. Example assumption 100 assisted/day × max 3 read calls = 300 calls/day, not rate entitlement; exact gateway caps unpublished. At pilot get partner QPS/cost terms. Cloud price research is not needed for zero-cost local plan; secure production deployment separate.

## Observability and SLOs
Local targets: p95 solver under 500ms bounded fixture, p95 fixture endpoint <1s, recovery fixture under 15min, no hard violation/security exposure. Actual app measurements pending. Event names allow only engineering statuses and latency, no IDs relating to students/provider or body; no production telemetry of provider data without permission. Health check and startup validate keys/DB/migrations. No user-level financial analytics. 
## Release and incident runbook
- Fresh clone from private repo, pin dependency versions, migrate test DB, run unit/prop/integration/E2E/build. Save test output privately. Check no secrets via git diff and history, dependency advisories (SDK redirect issue patched), correct fixture labels and no writes.
- Failure: stop feature changes, use working prior private commit + same migration compatibility; avoid restoring actual data from seed. Clean seed and known video. If DB issue, stop app and restore synthetic seed, do not fabricate user state. If live 401/403/429/schema error, disable read route and use a separate fixture occasion, not mix data. If data incident, pause testing/revoke sessions/purge and review before restart.
- Before submission verify registration, same email/team name, PDF ≤5 slides and video access via approved route. Keep private local MP4 backup; exact deadline/time not assumed. No unauthorized public publication. 
