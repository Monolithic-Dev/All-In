# AllIn 2.0

**Privacy-preserving group dining & outing coordination** — deterministic, evidence-backed planning with zero private disclosure and unanimous version-bound consent.

## Architecture
- **Framework**: Next.js 15 (App Router, TypeScript, Node runtime)
- **Database**: PostgreSQL 16 + Drizzle ORM (`src/server/db/schema.ts`, `drizzle/`)
- **Security**: AES-256-GCM + AAD (`occasionId:memberId`) for private constraints & assignments, canonical JSON HMAC-SHA256 for plan integrity, `httpOnly` `sameSite=lax` session cookies, Origin/CSRF checks, and `no-store` headers.
- **Solver**: Pure deterministic kernel (`src/domains/planning/solver.ts`) using integer paise, hard constraint checks, and zero external writes (`FIXTURE` mode).
- **UI**: Tailwind CSS v4 + Framer Motion scroll-reveal animations with `prefers-reduced-motion` support.

## Local Setup
1. Copy `.env.example` to `.env` and populate `DATABASE_URL`, `APP_ENCRYPTION_KEY` (64 hex chars), and `APP_HMAC_KEY` (64 hex chars).
2. Start PostgreSQL:
   ```bash
   docker compose up -d postgres postgres-test
   ```
3. Install dependencies & run migrations:
   ```bash
   pnpm install --frozen-lockfile
   pnpm db:migrate
   ```
4. Start development server:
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
