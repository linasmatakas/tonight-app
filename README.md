# Tonite

A neon-inspired evening planning app and a personal playground for trying out AI coding workflows, frontend architecture, and Storybook tooling.

**[Live App Demo →](https://tonight-app-p0z8.onrender.com/?past=true)** *(may take ~60s to wake up)* · **[Storybook & Architecture Overview →](https://linasmatakas.github.io/tonight-app/)**

| | |
| :---: | :---: |
| ![App Dashboard](./docs/screenshots/1_App-Dashboard.png) | ![App Modal Form](./docs/screenshots/2_App-Modal-Form.png) |
| ![Storybook Overview Graph](./docs/screenshots/3_Storybook-Overview-Graph.png) | ![Storybook Playground Autocomplete](./docs/screenshots/4_Storybook-Playground-Autocomplete.png) |

## Under the Hood

- **Architecture as tests** — 4-tier boundary rules (`shell/` → `domains/` → `ui/` → `types/`/`schemas/`/`data/`/`utils/`) and acyclic domain checks.
- **Contract-first API** — Shared Zod schemas drive both Express routes and typed client calls, extracted directly into Storybook.
- **Storybook overview** — Component stories + `.play.ts` interaction tests alongside live Dependency Map, API Contracts, Theme Overview, Build Metrics, Knip Audit, and UI Health pages.
- **AI guardrails** — [`AGENTS.md`](./AGENTS.md) and [`docs/`](./docs/) keep architecture, styling tokens, and workflows consistent across edits.

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Router & Query · Zustand · Motion · React Hook Form + Zod · Express · PostgreSQL (Neon) · Drizzle ORM · Leaflet · Storybook · Vitest · Bun

## Run Locally

```bash
bun install
bun run dev:app        # App + API on http://localhost:3000
bun run dev:storybook  # Storybook on http://localhost:6006
```

> [!NOTE]
> Requires `DATABASE_URL` in `.env` pointing to a PostgreSQL (Neon) database — pending Drizzle migrations in `server/db/migrations/` apply automatically on boot (see [`docs/DATABASE.md`](./docs/DATABASE.md) and [`.env.example`](./.env.example)). Demo accounts (`maya`, `lukas`, `sara`, `kenji`, `elena` `@tonight.dev`, password `Password1!`) are available via the 1-click switcher in the Sign In modal.
