# Tonite

An evening-planning web app where people build a 3-slot tonight itinerary, explore local and global plans on a hex-clustered spatial map, and +1 ideas whether going out or staying in. Built with React 19, TypeScript, and a contract-first backend, paired with a System Observatory inside Storybook for inspecting architecture boundaries, data lineage, and UI health.

- **[System Observatory & Storybook →](https://linasmatakas.github.io/tonight-app/)**
- **[Live App Demo →](https://tonight-app-p0z8.onrender.com/?past=true)** *(Free-tier instance may take ~60s to wake up on first load)*

| | |
| :---: | :---: |
| <img src="./docs/screenshots/1_App-Dashboard.png" alt="App Dashboard" height="320" /><br><sub>Tonight itinerary slots, city feed filters & activity cards</sub> | <img src="./docs/screenshots/2_App-Modal-Form.png" alt="App Modal Form" height="320" /><br><sub>Plan creation modal with category picker, interactive hex map & alias toggle</sub> |
| <img src="./docs/screenshots/3_Storybook-Overview-Graph.png" alt="Storybook Overview Graph" height="240" /><br><sub>Architecture & module dependency map inside Storybook</sub> | <img src="./docs/screenshots/4_Storybook-Playground-Autocomplete.png" alt="Storybook Playground Autocomplete" height="240" /><br><sub>Storybook Autocomplete playground, JSX usage & typed controls</sub> |

### Walkthrough Videos

<table>
  <tr>
    <td width="74%" align="center" valign="top">

https://github.com/user-attachments/assets/6601bcb9-742b-4939-893f-d864c003775c

<sub><b>Desktop:</b> Switching to Tonight Map, zooming into New York pins, browsing the list & previewing a plan</sub>

</td>
    <td width="26%" align="center" valign="top">

https://github.com/user-attachments/assets/f9ec1d2d-6ae5-44e8-85cd-713ab693ee5c

<sub><b>Mobile:</b> Animated intro, 1-click sign-in, itinerary & feed scroll, and <code>+ I'm in</code> confirmation</sub>

</td>
  </tr>
</table>

## Why It's Built This Way

- **Enforced boundaries over tribal knowledge**: Code is structured across 4 tiers (`shell/`, `domains/`, `ui/`, and `types|schemas|data|utils`) with acyclic dependency checks so features stay modular as the app grows (see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)).
- **Shared contracts end-to-end**: Zod schemas define the data contracts across Express endpoints, typed client calls, and documentation, reducing drift between API responses and UI states.
- **Deterministic inspection alongside UI work**: Storybook hosts both interactive component stories (with `.play.ts` checks) and live views for dependency mapping, database-to-API lineage, theme tokens, build metrics, and dead-code (Knip) audits.
- **Structured AI-assisted workflows**: Repository rules ([`AGENTS.md`](./AGENTS.md) and [`docs/`](./docs/)) keep AI-generated edits aligned with project conventions, tokens, and architectural boundaries instead of letting one-off prompts fragment the codebase.

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Router & Query · Zustand · Motion · React Hook Form + Zod · Express · PostgreSQL (Neon) · Drizzle ORM · Leaflet · Storybook · Vitest · Knip · Bun

## Run Locally

```bash
bun install
bun run dev:app                   # App + API on http://localhost:3000
bun run dev:storybook             # Storybook & System Observatory on http://localhost:6006
bun run lint:all && bun run test  # Format, ESLint, TypeScript & Vitest suite
```

> [!NOTE]
> Requires `DATABASE_URL` in `.env` pointing to a PostgreSQL (Neon) database. Pending Drizzle migrations in `server/db/migrations/` apply automatically on boot (see [`docs/DATABASE.md`](./docs/DATABASE.md) and [`.env.example`](./.env.example)). Demo accounts (`maya`, `lukas`, `sara`, `kenji`, `elena` `@tonight.dev`, password `Password1!`) are available via the 1-click switcher in the Sign In modal when `APP_ENV` is `local` or `development`.
