# Database & Deployment Guide

## Architecture
Persistence is split into isolated layers under `server/db/`:
- `server/db/schema.ts` — Single source of truth for PostgreSQL tables, columns, foreign keys, and indexes (Drizzle ORM).
- `drizzle/` — Versioned SQL migration files generated from `schema.ts` (committed to Git).
- `server/db/postgresAdapter.ts` — Neon PostgreSQL adapter (migrations, load, batched sync, `SELECT 1` health ping).
- `server/db/jsonAdapter.ts` — Isolated demo/test fallback (`data/tonight_db.json`) used automatically when `DATABASE_URL` is unset. Never mixed with Postgres logic and safe to remove once no longer needed.
- `server/db.ts` — Thin facade selecting Postgres (`DATABASE_URL` set) or JSON fallback (`DATABASE_URL` unset).

## Neon Branching (`local` / `dev` / `prod`)
Use one Neon project with three branches, each with its own **Pooled** (`-pooler`) `DATABASE_URL`:
- **`local`** → set in your local `.env` (gitignored) for day-to-day development and seeding.
- **`dev`** → set in your staging/dev Render service environment variables.
- **`production`** → set in your production Render service environment variables.

## Changing the Schema (Adding, Renaming, or Removing Columns)
1. Edit `server/db/schema.ts` (and update row mappers in `server/db/postgresAdapter.ts` if needed).
2. Generate a versioned SQL migration:
   ```bash
   bun run db:generate
   ```
3. Inspect the generated SQL in `drizzle/` (especially for column renames or drops) and commit it with your code change.
4. Apply pending migrations locally:
   ```bash
   bun run db:migrate
   ```
   Drizzle tracks applied migrations in Postgres's `__drizzle_migrations` table, so each migration runs exactly once per branch.

## Commands
- `bun run db:generate` — Generate a new SQL migration from `server/db/schema.ts` changes.
- `bun run db:migrate` — Apply all pending SQL migrations from `drizzle/` to `DATABASE_URL`.
- `bun run db:push` — Push schema directly to a throwaway dev branch without generating a migration file.
- `bun run db:seed` — Apply migrations and import demo data from `data/tonight_db.json` into `DATABASE_URL`.

## Deployment (Render)
- Set `DATABASE_URL` to the target Neon branch's **Pooled** connection string.
- Build command: `bun run prod:build` (or `bun run db:migrate && bun run prod:build` to migrate at build time).
- On startup, `initDatabase()` also runs pending Drizzle migrations automatically before accepting traffic, and `GET /api/health` verifies live Postgres connectivity (`storage: { mode: "postgres", ok: true }`).
