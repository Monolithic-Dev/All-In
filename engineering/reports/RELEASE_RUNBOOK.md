# AllIn release rehearsal

Run from a fresh checkout at the candidate commit. Use a private, isolated synthetic PostgreSQL database; never use production data for this rehearsal.

## Setup

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm db:seed:fixture
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm test:e2e
pnpm audit --prod --audit-level=high
```

Record the exact commit, Node/pnpm versions, database name, timestamps, exit code, and artifact path for every command. Do not paste secrets or cookies into evidence.

## Browser evidence

Capture synthetic screenshots and traces only at 360×800, 390×844, 768×1024, and 1440×900. Repeat the accessibility pass at 200% zoom, keyboard-only navigation, and reduced motion. Verify the source label, private-data boundary, and “no reservation / no payment” language are visible on the relevant screens.

## Rollback

Rollback application code by reverting the reviewed commit or deploying the previous immutable artifact. Do not run destructive schema rollback against a real database. For a synthetic database, discard and recreate the isolated database after preserving redacted logs.

## Retention

Keep only synthetic screenshots, redacted logs, and test summaries needed for review. Delete temporary tokens, browser profiles, and fixture databases after the demonstration.

