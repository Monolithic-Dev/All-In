# AllIn 2.0

**Privacy-preserving group dining & outing coordination** — deterministic, evidence-backed planning with zero private disclosure and unanimous version-bound consent.

## Architecture
- **Framework**: Next.js 15 (App Router, TypeScript, Node runtime)
- **Database**: PostgreSQL 16 + Drizzle ORM (`src/server/db/schema.ts`, `drizzle/`)
- **Security**: AES-256-GCM + AAD (`occasionId:memberId`) for private constraints & assignments, canonical JSON HMAC-SHA256 for plan integrity, `httpOnly` `sameSite=lax` session cookies, Origin/CSRF checks, and `no-store` headers.
- **Solver**: Pure deterministic kernel (`src/domains/planning/solver.ts`) using integer paise, hard constraint checks, and zero external writes (`FIXTURE` mode).
- **UI**: Tailwind CSS v4 + Framer Motion scroll-reveal animations with `prefers-reduced-motion` support.

## Local Setup
1. Copy `.env.example` to `.env` and populate `DATABASE_URL`, `APP_ENCRYPTION_KEY` (64 hex chars), `APP_HMAC_KEY` (64 hex chars), and `ALLIN_CSRF_KEY` (64 hex chars).
2. For Google sign-in, create or select a Supabase project, enable Google under **Authentication → Providers**, and add the following variables to `.env`:
   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-or-anon-key>
   ```
   Configure the deployed callback URL in **Authentication → URL Configuration → Redirect URLs**:
   `https://<production-domain>/api/v1/auth/google/callback`
   Add `http://localhost:3000/api/v1/auth/google/callback` only for local development. The application stores the PKCE verifier in an `httpOnly` cookie and exchanges the callback code server-side.
3. Start PostgreSQL:
   ```bash
   docker compose up -d postgres postgres-test
   ```
4. Install dependencies & run migrations:
   ```bash
   pnpm install --frozen-lockfile
   pnpm db:migrate
   ```
5. Start development server:
   ```bash
   pnpm dev
   ```

## Verification Commands
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```
