# Utility Invariants

All functions in `src/utils` must adhere to these rules:

- **Isolated Dependency Flow**: Import ONLY from `src/types` or pure standard/vendor libraries. Never import from `services/`, `context/`, `hooks/`, `components/`, or `server/`.
- **Pure & Stateless**: Pure input-to-output mapping. Zero module-level mutable variables, persistent caches, or side effects.
- **Data Only**: Return primitives or typed data objects. Never import React, render JSX, or return UI nodes.
- **Defensive & Resilient**: Guard all browser globals (`typeof window !== 'undefined'`). Fallback gracefully on bad inputs—never throw uncaught exceptions for calculation edge cases.
- **Bounded Scope**: Keep files domain-focused (e.g., `timeSlot.ts`). Never create catch-all junk files (`helpers.ts`, `common.ts`, `misc.ts`).
