# Database & Deployment Guide

## Architecture
All PostgreSQL persistence files are colocated under `server/db/`:
- `server/db/schema.ts` — Single source of truth for PostgreSQL tables, `IDENTITY` primary keys, foreign keys, and indexes (Drizzle ORM).
- `server/db/migrations/` — Versioned SQL migration files generated from `schema.ts` (committed to Git).
- `server/db/client.ts` — Pooled Neon Drizzle client factory, migrations runner, and SQL-to-domain row mappers.
- `server/db/repositories/` — Focused domain repositories (`usersRepo.ts`, `sessionsRepo.ts`, `activitiesRepo.ts`) owning transactional SQL queries.
- `server/db/postgresAdapter.ts` — Thin facade composing the domain repositories plus `ping()` / `close()`.
- `server/db/storeTypes.ts` — Strongly-typed input/outcome DTOs for persistence operations.
- `server/db.ts` — Fail-fast database lifecycle facade (`initDatabase`, `getStore`, `pingDatabase`, `closeDatabase`).

## Neon Branching (`local` / `dev` / `prod`)
Use one Neon project with three branches, each with its own **Pooled** (`-pooler`) `DATABASE_URL`:
- **`local`** → set in your local `.env` (gitignored) for day-to-day development.
- **`dev`** → set in your staging/dev Render service environment variables.
- **`production`** → set in your production Render service environment variables.

Use Neon copy-on-write branching (or `pg_dump` / `pg_restore`) to clone or reset databases between environments without custom seed scripts.

## Changing the Schema (Adding, Renaming, or Removing Columns)
1. Edit `server/db/schema.ts` (and update row mappers in `server/db/postgresAdapter.ts` if needed).
2. Generate a versioned SQL migration:
   ```bash
   bun run db:generate
   ```
3. Inspect the generated SQL in `server/db/migrations/` (especially for column renames or drops) and commit it with your code change.
4. Apply pending migrations locally:
   ```bash
   bun run db:migrate
   ```
   Drizzle tracks applied migrations in Postgres's `__drizzle_migrations` table, so each migration runs exactly once per branch.

## Commands
- `bun run db:generate` — Generate a new SQL migration in `server/db/migrations/` from `server/db/schema.ts`.
- `bun run db:migrate` — Apply all pending SQL migrations from `server/db/migrations/` to `DATABASE_URL`.
- `bun run db:push` — Push schema directly to a throwaway dev branch without generating a migration file.

## Deployment (Render)
- Set `DATABASE_URL` to the target Neon branch's **Pooled** connection string (required; server fails fast on startup if missing or unreachable).
- Build command: `bun run prod:build` (or `bun run db:migrate && bun run prod:build` to migrate at build time).
- On startup, `initDatabase()` automatically applies pending Drizzle migrations before accepting traffic, and `GET /api/health` verifies live Postgres connectivity (`storage: { mode: "postgres", ok: true }`).
