# Architecture & Engineering Guidelines

Core architectural standards and design self-check criteria for feature additions, refactors, and structural changes.

---

## 1. Core Principles

- **Domain-Bounded Modularity**: Avoid monolithic catch-all modules and untyped utility dumps. Decompose logic into focused, single-responsibility domain modules with localized types, services, and persistence.
- **Frontend Layering (UI / Shell / Domains)**:
  - `ui/`, `store/ui/`, `hooks/ui/` (Col 3 — Shared UI System): Domain-agnostic UI primitives, pure UI overlay/feedback Zustand stores (`useModal`, `useToast` via `#shared/store/ui`), and UI/control hooks (`#shared/hooks/ui`). Mutually decoupled from Column 2 so domain logic stays headless and primitives stay stateless.
  - `store/`, `hooks/`, `services/` (Col 2 — Headless Shared State & Services): Cross-domain headless Zustand stores, headless browser/utility hooks, and transport/platform services outside `*/ui/` subfolders.
  - `shell/` (Col 1 — App Shell & Routing): Application-wide frame, layout containers, navigation mastheads, footers, global overlay/dialog hosts (`modalRegistry.ts`), root layout (`RootLayout.tsx`), and the thin TanStack Router orchestrator (`router.ts`) that mounts domain route factories backed by search schemas (`src/schemas/routes.ts`), global route paths (`src/types/routes.ts`), and domain-colocated route helpers.
  - `domains/<name>/`: Domain-bounded slices exposing cross-domain public APIs strictly via `index.ts` (shared `store/` hooks and reusable `widgets/`), while routed domains colocate their own `createRoute` / `lazyRouteComponent` setup in `ui/routes.ts` next to their `ui/*` views and `state/`, `services/`, and `utils/` remain strictly private.
- **Layer Purity & Infrastructure Colocation**: Keep generic infrastructure layers (networking, caching, UI primitives) domain-agnostic. Business rules, validations, and entity lifecycles belong inside their domain directories. Peer services in the same infrastructure layer collaborate directly.
- **Predictable Result Contracts**: Service boundaries, repository methods, and asynchronous data hooks must return explicit Result structures (`{ ok: true, data } | { ok: false, error }`) instead of throwing exceptions for anticipated operational outcomes.
- **Interaction Density & Fidelity**: Retain granular, user-authored inputs with defensive length and format constraints. Avoid competing secondary triggers in compact contextual views.
- **Temporal Bounds & Lifecycles**: Accurately reflect entity states; past or expired entities render static indicators instead of active interaction triggers. Ensure all overlays, modals, and event listeners clean up safely on unmount.

---

## 2. Pre-Completion Self-Check

Before finalizing changes, verify:
1. **Contract Ownership**: Are domain models and discriminated unions used consistently without loose string literals?
2. **Layer Boundary**: Are business rules kept out of generic infrastructure, and UI components kept out of lower-level services?
3. **Control Flow**: Does this API or data bridge return a typed Result instead of forcing `try/catch` boilerplate?
4. **Overlay & Teardown Safety**: Do modals, drawers, and scroll locks guarantee an exit path and unmount cleanly?
5. **Component Focus**: Are complex views decomposed into single-responsibility sub-components?
