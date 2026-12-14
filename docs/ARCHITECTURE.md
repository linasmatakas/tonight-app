# Architecture & Engineering Guidelines

Core architectural standards for feature additions, refactors, and structural changes.

- **Frontend Layering (UI / Shell / Domains)**:
  - `ui/`, `store/ui/`, `hooks/ui/` (Col 3 — Shared UI System): Domain-agnostic UI primitives, pure UI overlay/feedback Zustand stores (`#shared/store/ui`), and UI/control hooks (`#shared/hooks/ui`). Mutually decoupled from Column 2 so domain logic stays headless and primitives stay stateless.
  - `store/`, `hooks/`, `services/` (Col 2 — Headless Shared State & Services): Cross-domain headless Zustand stores, headless browser/utility hooks, and transport/platform services outside `*/ui/` subfolders.
  - `shell/` (Col 1 — App Shell & Routing): Application frame, layout containers, navigation, global overlay/dialog hosts, root error boundary, shared query client and error sink, lazy-loaded workspace boundary (keeping entry and intro modules lean), and the thin router orchestrator mounting domain route factories.
  - `domains/<name>/`: Domain-bounded slices exposing cross-domain public APIs strictly via `index.ts` (shared `store/` hooks and reusable `widgets/`). Routed domains colocate route factories next to their `ui/*` views and UI/router-coupled controller hooks, while `state/`, `services/`, and `utils/` remain private and headless.
- **Layer Purity & Infrastructure Colocation**: Keep generic infrastructure layers (networking, caching, UI primitives) domain-agnostic. Business rules, validations, and entity lifecycles belong inside their domain directories. Peer services in the same infrastructure layer collaborate directly.
- **Predictable Result Contracts**: Return explicit Result structures (`{ ok: true, data } | { ok: false, error }`) for anticipated outcomes instead of throwing. Avoid ad-hoc `try/catch/finally` by wrapping throwing external APIs through shared Result helpers, and own async pending/deduplication lifecycles in domain stores or state hooks rather than UI components.
- **Signal-over-Noise & Interaction Density**: Maintain one clear primary path per task; avoid redundant status banners, competing secondary triggers, and unnecessary UI noise while preserving granular user inputs with defensive length and format constraints.
- **Overlay & Teardown Safety**: Ensure all overlays, modals, scroll locks, and event listeners guarantee an exit path and clean up safely on unmount; guard post-await UI updates against unmount and deduplicate in-flight async actions.
- **Server-Enforced Trust Boundaries**: Enforce security, authorization, validation, and anti-enumeration boundaries server-side rather than trusting client state or exposing sensitive values in previews or notifications.
