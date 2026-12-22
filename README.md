# AllIn

<div align="center">
  <img src="src/app/icon.svg" alt="AllIn logo" width="76" height="76" />
  <h1>Make a plan everyone can say yes to.</h1>
  <p><strong>Privacy-first group dining and outing coordination.</strong><br />AllIn keeps personal limits private, verifies the facts a group needs, and produces one reviewable plan before anyone books.</p>
  <p>
    <a href="https://all-in-pi.vercel.app/"><img src="https://img.shields.io/badge/Live_preview-all--in--pi.vercel.app-ff7a18?style=for-the-badge&logo=vercel&logoColor=white" alt="Live preview" /></a>
    <a href="https://github.com/Monolithic-Dev/All-In/actions"><img src="https://img.shields.io/badge/CI-GitHub_Actions-24292f?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" /></a>
    <a href="https://all-in-pi.vercel.app/healthz"><img src="https://img.shields.io/badge/healthz-online-16a34a?style=for-the-badge&logo=statuspage&logoColor=white" alt="Health check" /></a>
  </p>
</div>

<p align="center">
  <img src="docs/assets/allin-readme-banner.png" alt="Abstract AllIn flow from private constraints to a shared plan" width="100%" />
</p>

> AllIn is designed around a simple promise: a group should be able to agree on *where to go* without forcing anyone to publish their budget, dietary constraints, or private preferences.

<div align="center">

**[Open the live preview](https://all-in-pi.vercel.app/)** · **[Read the product contract](docs/00_START_HERE.md)** · **[Inspect the API contract](docs/contracts/openapi.json)**

</div>

## What AllIn does

AllIn turns a vague group plan into a consent-aware, evidence-backed decision:

1. A host creates an outing with a place, time window, group size, and public budget envelope.
2. Guests join through a one-time invite token without needing an account.
3. Each guest adds private constraints such as their personal budget and dietary preferences.
4. The host collects read-only evidence for restaurants, menus, charges, slots, and capacity.
5. A deterministic solver classifies candidates as `PASS`, `FAIL`, or `UNKNOWN`, then ranks the viable options.
6. Everyone reviews the same proposal revision and accepts, declines, or requests repair.
7. A simulated receipt records the agreed plan without ever placing a booking or charging a payment method.

The result is a group decision that is explainable, version-bound, and safe to review before any real-world action.

## Product tour

The screenshots below are captured from the application in dark mode. They show the public entry points and the major product surfaces without exposing real users, secrets, or provider data.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/home-dark.png" alt="AllIn dark-mode landing page" /></td>
    <td width="50%"><img src="docs/assets/screenshots/new-dark.png" alt="AllIn dark-mode planning desk" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Landing page: private inputs, dated evidence, one decision.</sub></td>
    <td align="center"><sub>Planning desk: create an outing or join with an invite.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/join-dark.png" alt="AllIn dark-mode join flow" /></td>
    <td width="50%"><img src="docs/assets/screenshots/integrations-dark.png" alt="AllIn dark-mode evidence integrations page" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Invite flow: a guest can join without registration.</sub></td>
    <td align="center"><sub>Evidence connection: read-only MCP boundary and source-labelled facts.</sub></td>
  </tr>
</table>

<details>
  <summary><strong>More screens: authentication, profile, and dashboard</strong></summary>
  <br />
  <table>
    <tr>
      <td width="50%"><img src="docs/assets/screenshots/login-dark.png" alt="AllIn dark-mode login page" /></td>
      <td width="50%"><img src="docs/assets/screenshots/signup-dark.png" alt="AllIn dark-mode signup page" /></td>
    </tr>
    <tr>
      <td width="50%"><img src="docs/assets/screenshots/profile-dark.png" alt="AllIn dark-mode profile page" /></td>
      <td width="50%"><img src="docs/assets/screenshots/dashboard-dark.png" alt="AllIn dark-mode dashboard" /></td>
    </tr>
  </table>
</details>

## Feature map

| Capability | What is implemented | Safety boundary |
| --- | --- | --- |
| Anonymous group journey | Create and join an outing without mandatory registration | Account features never gate `/new` or `/join` |
| Private constraints | Per-member budget and dietary inputs are encrypted at rest | Private values are excluded from shared DTOs and group summaries |
| Deterministic planning | Integer-money feasibility checks, `PASS` / `FAIL` / `UNKNOWN`, ranking, expiry, capacity, and time-window rules | No opaque model decides whether a plan is feasible |
| Proposal and consent | Up to three redacted candidates, version-bound decisions, unanimous agreement, withdraw/reopen paths | A decision is tied to the exact proposal revision |
| Repair | Changed evidence or constraints can supersede a proposal and restart the decision loop | Stale approvals do not silently survive a material change |
| Evidence | Menus, charges, time slots, capacity signals, source labels, and evidence bundles | Evidence is read-only and attached to an outing revision |
| Swiggy Dineout MCP | OAuth connection, token refresh, schema validation, retry/backoff, timeout handling, and a strict read allowlist | No booking, cart, payment, order, or provider write tool is permitted |
| Authentication | Email/password account flow plus Google OAuth through Supabase PKCE | Access and refresh tokens are held in `httpOnly` cookies; callback exchange is server-side |
| Saved profile | Preferred area, private budget default, display name, and dietary preferences | Defaults are personal shortcuts, never public profile data |
| Location discovery | Google Places when configured, then Photon and Nominatim fallback | Suggestions are best-effort and source-labelled |
| AI-assisted draft | Optional Groq or Gemini extraction of title, area, group size, budget, and dietary tags | Deterministic parsing remains the fallback; provider output is schema-validated and rate-limited |
| UX system | Responsive App Router surfaces, dark/light theme, scroll reveals, keyboard-friendly controls, reduced-motion support, and inline recovery states | Motion is progressive enhancement, not a requirement for completing the flow |
| Operations | `/healthz`, `/readyz`, request IDs, security headers, rate limiting, migrations, and CI checks | Readiness fails closed when the database is unavailable |

## Application surfaces

| Surface | Route | Purpose |
| --- | --- | --- |
| Landing | `/` | Explain the product and start a journey |
| Planning desk | `/new` | Choose host or guest path |
| Join | `/join` | Redeem an invite token without registration |
| Occasion workspace | `/o/[id]` | Shared outing state and navigation |
| Private member view | `/o/[id]/me` | Enter or update personal constraints |
| Discovery | `/o/[id]/discover` | Inspect restaurant evidence before planning |
| Evidence | `/o/[id]/evidence` | Review dated facts and evidence bundles |
| Plans | `/o/[id]/plans` | Compare redacted candidate proposals |
| Review | `/o/[id]/review` | See the current member's private breakdown and decide |
| Agreement | `/o/[id]/agreement` | Show generic waiting/ready state without leaking vote counts |
| Repair | `/o/[id]/repair` | Recover from superseded evidence or constraints |
| Receipt | `/o/[id]/receipt` | Show the refresh-safe simulated outcome |
| Closed | `/o/[id]/closed` | Terminal outing state |
| Privacy | `/o/[id]/privacy` | Explain what is and is not shared |
| Integrations | `/integrations` | Inspect Swiggy MCP capabilities and evidence status |
| Profile | `/profile` | Edit saved private defaults |
| Dashboard | `/dashboard` | Signed-in occasion shortcuts |
| Auth | `/login`, `/signup` | Email/password and Google entry points |
| Operations | `/healthz`, `/readyz` | Liveness and database readiness |

## Architecture

AllIn keeps the deterministic planning kernel independent from network and UI concerns. The browser talks to typed Next.js route handlers; route handlers validate requests, enforce origin and rate limits, and delegate to server-only domain services.

```mermaid
flowchart LR
    U[Browser UI\nApp Router + Framer Motion] --> R[Next.js route handlers\nJSON API + request IDs]
    R --> A[Auth boundary\nSupabase PKCE + cookies]
    R --> O[Occasion services\ninvites, private inputs, evidence]
    R --> P[Planning kernel\nfeasibility + ranking + consent]
    R --> M[MCP adapter\nread-only Swiggy allowlist]
    R --> L[Location adapter\nGoogle Places / Photon / Nominatim]
    O --> C[Crypto boundary\nAES-256-GCM + HMAC]
    O --> D[(PostgreSQL\nDrizzle ORM)]
    P --> D
    M --> S[Swiggy Dineout MCP\nread-only tools only]
    A --> SB[Supabase Auth\nGoogle provider]
    U --> T[Theme + motion system\nreduced-motion aware]

    classDef ui fill:#151821,stroke:#ff7a18,color:#fff;
    classDef core fill:#201b2a,stroke:#b184ff,color:#fff;
    classDef data fill:#132421,stroke:#21c77a,color:#fff;
    class U,T ui;
    class R,A,O,P,M,L,C core;
    class D,S,SB data;
```

### Request lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant H as Route handler
    participant V as Validation + security
    participant S as Domain service
    participant DB as PostgreSQL
    participant E as Evidence adapter

    B->>H: JSON request + Origin + CSRF token
    H->>V: Parse schema, rate limit, same-origin check
    V-->>H: Validated input or structured error
    H->>S: Execute transaction with expected revision
    S->>DB: Read/write scoped domain state
    S->>E: Read evidence only when the flow requires it
    E-->>S: Normalized, source-labelled facts
    S->>DB: Persist revision, proposal, consent, or receipt
    DB-->>H: Result
    H-->>B: `{ data, requestId }` or `{ error, requestId }`
```

## User flow

```mermaid
flowchart TD
    A[Landing page] --> B{Choose a path}
    B -->|Host| C[Create outing]
    B -->|Guest| D[Redeem invite]
    C --> E[Share one-time invite]
    D --> F[Enter private constraints]
    E --> F
    F --> G[Collect read-only evidence]
    G --> H[Run deterministic solver]
    H --> I{Candidate status}
    I -->|PASS| J[Publish redacted proposal]
    I -->|UNKNOWN| K[Request more evidence]
    I -->|FAIL| L[No-plan or repair state]
    K --> G
    L --> M[Change constraint or evidence]
    M --> H
    J --> N[Each member reviews privately]
    N --> O{All accept this revision?}
    O -->|No| P[Decline or repair]
    O -->|Yes| Q[Simulated receipt]
    P --> M
```

## Planning process

```mermaid
stateDiagram-v2
    [*] --> COLLECTING
    COLLECTING --> EVIDENCE_READY: host registers evidence
    EVIDENCE_READY --> SOLVING: explicit solve request
    SOLVING --> PROPOSED: candidates pass
    SOLVING --> NEEDS_EVIDENCE: candidates remain unknown
    SOLVING --> UNRESOLVED: every candidate fails
    NEEDS_EVIDENCE --> EVIDENCE_READY: new evidence
    UNRESOLVED --> REPAIRING: constraint or price changes
    PROPOSED --> ACCEPTING: proposal published
    ACCEPTING --> AGREED: unanimous version-bound consent
    ACCEPTING --> REPAIRING: decline or superseding input
    REPAIRING --> SOLVING: new revision
    AGREED --> SIM_RECEIPT: explicit receipt request
    SIM_RECEIPT --> CLOSED: close outing
    CLOSED --> [*]
```

## Privacy and safety model

- Private constraints are encrypted with AES-256-GCM and associated data bound to the occasion and member identity.
- Plan integrity uses canonical JSON and HMAC-SHA256 so a proposal cannot be silently altered between review and consent.
- Session, Supabase, and Swiggy credentials are handled through `httpOnly`, `sameSite=lax` cookies; refresh tokens are never returned as JSON to the browser.
- Request handlers enforce same-origin checks, CSRF checks for writes, structured validation, rate limits, request IDs, and `no-store` behavior where appropriate.
- Shared views intentionally expose only the minimum group facts. Private budgets, dietary details, and personal breakdowns stay on member-scoped views.
- MCP responses are normalized and rejected when they contain schema drift, unsafe HTML, JavaScript URLs, inline handlers, or prompt-injection directives.
- The application has no booking, payment, cart, ordering, or autonomous provider-write capability.

## Swiggy Dineout MCP boundary

The integration is intentionally narrow. All live calls must pass through the server-side adapter and the exact read-only allowlist:

```text
search_restaurants_dineout
get_restaurant_details
get_available_slots
```

The adapter also provides:

- OAuth authorization-code + PKCE flow with per-user encrypted token storage.
- `initialize` and `tools/list` capability probing.
- 10-second timeouts, retryable error classification, `Retry-After` handling, and redirect blocking.
- Normalization of JSON and SSE responses.
- Schema drift checks and fail-closed behavior when an allowlisted tool is missing.
- Fixture mode for deterministic local development and demos.

`FIXTURE` is the safe default. Live reads require an explicitly configured user connection plus `APP_MODE=LIVE` and `ALLOW_PROVIDER_READ=true`; fixture controls are rejected in production.

## AI draft enrichment

The AI integration is deliberately small and optional. `POST /api/v1/ai/parse-outing` accepts a natural-language brief and returns a validated draft containing a title, area, group size, budget, and dietary tags.

- Set `AI_PROVIDER=groq` with `GROQ_API_KEY`, or `AI_PROVIDER=gemini` with `GEMINI_API_KEY`.
- Groq defaults to `llama-3.1-8b-instant` through `GROQ_MODEL`.
- The provider is given an explicit JSON-only instruction and a five-second timeout.
- Provider output is validated and bounded; invalid or unavailable output falls back to `deterministic-nlp-v1`.
- The planner never delegates feasibility, consent, privacy, or booking decisions to an LLM.

## Tech stack

<div align="center">
  <a href="https://techicons.dev/icons/nextjs"><img src="https://icon.icepanel.io/Technology/svg/Next.js.svg" alt="Next.js" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/typescript"><img src="https://icon.icepanel.io/Technology/svg/TypeScript.svg" alt="TypeScript" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/react"><img src="https://icon.icepanel.io/Technology/svg/React.svg" alt="React" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/tailwindcss"><img src="https://icon.icepanel.io/Technology/svg/Tailwind-CSS.svg" alt="Tailwind CSS" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/nodejs"><img src="https://icon.icepanel.io/Technology/svg/Node.js.svg" alt="Node.js" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/postgresql"><img src="https://icon.icepanel.io/Technology/svg/PostgresSQL.svg" alt="PostgreSQL" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/google"><img src="https://icon.icepanel.io/Technology/svg/Google.svg" alt="Google" width="54" height="54" /></a>
  <a href="https://techicons.dev/icons/vercel"><img src="https://icon.icepanel.io/Technology/svg/Vercel.svg" alt="Vercel" width="54" height="54" /></a>
</div>

| Layer | Technology | Why it is here |
| --- | --- | --- |
| Web runtime | Next.js 15 App Router, React 19, TypeScript | One typed full-stack boundary for UI, route handlers, and server components |
| Styling | Tailwind CSS v4, custom design tokens, local Manrope + Space Grotesk fonts | Responsive visual system with reliable light/dark rendering |
| Motion and icons | Framer Motion, Phosphor Icons | Scroll reveals and product iconography with reduced-motion support |
| Data | PostgreSQL, Drizzle ORM, Supabase-hosted Postgres | Relational domain state, migrations, transactions, and readiness checks |
| Identity | Supabase Auth, Google OAuth, PKCE | Hosted identity without exposing service-role credentials |
| Provider boundary | Swiggy Dineout MCP over JSON-RPC/SSE | Read-only restaurant, menu, slot, and capacity evidence |
| AI draft | Groq or Gemini, deterministic parser fallback | Optional natural-language prefill without delegating domain decisions |
| Quality | Vitest, fast-check, Playwright, ESLint, TypeScript | Unit, property, integration, browser, lint, and build confidence |
| Delivery | GitHub Actions, Vercel, Drizzle migrations | Reviewable Git flow and reproducible deployment |

> Tech icons are linked to their corresponding [TechIcons.dev](https://techicons.dev/) pages. The icon CDN URLs are used only as README presentation assets.

## Repository structure

```text
All-In/
├── src/
│   ├── app/                  # App Router pages, route handlers, health endpoints
│   ├── components/           # Shared UI, navigation, motion, forms, and product visuals
│   ├── domains/              # Planning and occasion business rules
│   ├── adapters/             # MCP fixture/live adapters and normalization
│   ├── server/               # DB, auth, crypto, validation, rate limiting, geo
│   ├── shared/               # Cross-boundary types, money, time, mode, invite helpers
│   └── styles/               # Design tokens and local font declarations
├── drizzle/                 # Versioned PostgreSQL migrations
├── docs/
│   ├── phases/              # Phasewise implementation briefs and gates
│   ├── contracts/           # OpenAPI and schema references
│   ├── verification/        # Evidence scripts, reports, and audit helpers
│   ├── build_runbooks/      # Phase execution and release runbooks
│   └── assets/              # README banner and product screenshots
├── scripts/                 # Seed, fixture, MCP stub, benchmark, and maintenance tools
├── tests/                   # Unit, integration, and Playwright acceptance suites
└── .github/workflows/       # CI checks
```

## Local development

### Requirements

- Node.js 20 or newer
- pnpm 9 or newer
- PostgreSQL 16, or Docker Desktop for the included compose setup
- Optional: a Supabase project for Google sign-in, a Swiggy developer connection for live MCP reads, and a Groq/Gemini key for provider-assisted draft parsing

### Setup

```bash
git clone https://github.com/Monolithic-Dev/All-In.git
cd All-In
pnpm install --frozen-lockfile
copy .env.example .env       # PowerShell; use cp on macOS/Linux
```

Populate `.env` before importing server modules:

```dotenv
DATABASE_URL=postgresql://postgres:<password>@<host>:5432/postgres
APP_ENCRYPTION_KEY=<64-hex-characters>
APP_HMAC_KEY=<different-64-hex-characters>
ALLIN_CSRF_KEY=<third-64-hex-characters>
APP_KEY_ID=local-v1
NODE_ENV=development
APP_ORIGIN=http://localhost:3000
APP_MODE=FIXTURE
ALLOW_PROVIDER_READ=false
ENABLE_FIXTURE_DEMO_CONTROLS=false
APP_TZ=Asia/Kolkata
```

If the PostgreSQL password contains `@`, encode it inside the URL as `%40` (for example, `my@password` becomes `my%40password`). Do not commit `.env`; it is ignored by Git.

Start the local database and migrate:

```bash
docker compose up -d postgres postgres-test
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Fixture mode is hermetic and is the recommended first run.

### Supabase Google sign-in

1. Create or select a Supabase project.
2. Enable Google under **Authentication → Providers**.
3. Add the project URL and publishable/anon key:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-or-anon-key>
   ```

4. Add these redirect URLs in **Authentication → URL Configuration → Redirect URLs**:

   ```text
   http://localhost:3000/api/v1/auth/google/callback
   https://all-in-pi.vercel.app/api/v1/auth/google/callback
   ```

5. In Google Cloud Console, register the Supabase callback URL shown by the Supabase provider configuration. The app itself exchanges the callback code server-side and returns to the application origin.

### Optional live MCP mode

Use the UI connection flow after authentication. For a controlled host-only live read session, configure the production origin and enable the safety gate:

```dotenv
APP_MODE=LIVE
ALLOW_PROVIDER_READ=true
APP_ORIGIN=https://all-in-pi.vercel.app
```

The browser must not be given a provider bearer token. All tokens are associated with the signed-in user and encrypted in the database.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Turbopack development server |
| `pnpm build` | Create the production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run the repository lint gate |
| `pnpm typecheck` | Run strict TypeScript checking |
| `pnpm test` | Run unit tests |
| `pnpm test:integration` | Run integration tests against the configured test database |
| `pnpm test:e2e` | Run Playwright browser acceptance tests |
| `pnpm db:generate` | Generate a Drizzle migration from schema changes |
| `pnpm db:migrate` | Apply versioned migrations |
| `pnpm db:seed:fixture` | Seed the deterministic demo scenario |
| `pnpm mcp:stub` | Start the local MCP protocol stub |
| `pnpm benchmark:solver` | Run the solver benchmark |

Before opening a pull request, run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

## Deployment

The repository is connected to Vercel from `main`. The current public preview is:

```text
https://all-in-pi.vercel.app
```

The deployment serves the public UI and `/healthz`. `/readyz` intentionally reports `database: down` until the production database and application environment variables have been added to Vercel.

For a complete production configuration, add the following in Vercel **Project → Settings → Environment Variables** for the Production environment:

- `DATABASE_URL`
- `APP_ENCRYPTION_KEY`
- `APP_HMAC_KEY`
- `ALLIN_CSRF_KEY`
- `APP_KEY_ID`
- `NODE_ENV=production`
- `APP_ORIGIN=https://all-in-pi.vercel.app`
- `APP_MODE=FIXTURE` initially, or `LIVE` only after the provider connection is approved
- `ALLOW_PROVIDER_READ=false` initially, or `true` only for the controlled live-read rollout
- `ENABLE_FIXTURE_DEMO_CONTROLS=false`
- `APP_TZ=Asia/Kolkata`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- optional `GOOGLE_MAPS_API_KEY`, `AI_PROVIDER`, `GROQ_API_KEY`, `GROQ_MODEL`, or `GEMINI_API_KEY`

Apply migrations from a trusted environment with the same production database URL, then verify:

```bash
curl https://all-in-pi.vercel.app/healthz
curl https://all-in-pi.vercel.app/readyz
```

Expected readiness output after configuration:

```json
{"status":"ok","checks":{"database":"up"}}
```

## Testing and evidence

The repository keeps implementation evidence alongside the code instead of treating a green build as product completion.

- Phase contracts: [docs/phases](docs/phases/)
- Starting point: [docs/00_START_HERE.md](docs/00_START_HERE.md)
- Architecture and data model: [docs/General docs/06_SYSTEM_ARCHITECTURE_AND_DATA_MODEL.md](docs/General%20docs/06_SYSTEM_ARCHITECTURE_AND_DATA_MODEL.md)
- API contract: [docs/contracts/openapi.json](docs/contracts/openapi.json)
- Database contract: [docs/contracts/schema_reference.sql](docs/contracts/schema_reference.sql)
- MCP evidence: [docs/MCP_RUNTIME_EVIDENCE.md](docs/MCP_RUNTIME_EVIDENCE.md)
- Verification guide: [docs/verification/README.md](docs/verification/README.md)
- Deployment runbook: [docs/General docs/22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md](docs/General%20docs/22_DEPLOYMENT_AND_ENTERPRISE_READINESS.md)

## Current status and honest limits

### Complete in the repository

- End-to-end fixture journey from create/join through evidence, solver, consent, repair, and simulated receipt.
- Supabase-compatible Google PKCE integration and profile defaults.
- Read-only Swiggy MCP adapter with explicit allowlist and protocol hardening.
- Responsive public surfaces, dashboard, integrations, authentication, profile, theme toggle, and reduced-motion-aware animation.
- PostgreSQL schema, Drizzle migrations, crypto boundaries, health/readiness endpoints, API contracts, and CI/test tooling.
- Vercel project connected to the GitHub `main` branch and public UI deployed.

### Still requires environment or external approval

- Vercel Production environment variables and database migration have to be completed before `/readyz` can become ready.
- Google OAuth requires the Supabase provider and redirect URLs to be configured for the final origin.
- Live Swiggy Dineout reads require the approved provider connection and an explicit `LIVE` rollout; fixture mode remains the safe default.
- The app does not make real reservations, process payments, place orders, or claim provider capacity as a booking guarantee.
- Research, commercial validation, and organiser-specific submission evidence remain separate from software implementation and are tracked in `docs/General docs/`.

## Contributing

Use a reviewable branch and keep commits focused:

```bash
git switch -c feat/<short-scope>
git add <files>
git commit -m "feat: describe one coherent change"
git push -u origin feat/<short-scope>
```

Pull requests should include:

- the problem and user journey changed;
- screenshots or browser evidence for UI changes;
- migration and environment notes for backend changes;
- exact verification commands and their results;
- explicit fixture/live mode and external-provider assumptions.

Do not commit secrets, real access tokens, private user data, or generated `.next` output.

## License and project context

This repository was built as a Swiggy Dineout MCP integration project. Provider access is deliberately read-only, fixture data is synthetic, and all claims about real-world availability must remain labelled as evidence rather than guarantees.
