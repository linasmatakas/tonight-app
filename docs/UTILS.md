# Utility Invariants

All functions in `src/utils` must adhere to these rules:

- **Isolated Dependency Flow**: Import ONLY from `src/types` or pure standard/vendor libraries. Never import from `services/`, `context/`, `hooks/`, `components/`, or `server/`.
- **Stateless & Idempotent**: No module-level mutable variables, persistent caches, or hidden closures. Factory or builder helpers (e.g. SDK instances, formatters) must be deterministic and caller-owned.
- **Framework-Agnostic**: Return primitives, typed data contracts, or configured library instances. Never import React, render JSX, or return UI components.
- **Defensive & Resilient**: Guard all browser globals (`typeof window !== 'undefined'`). Fallback gracefully on bad inputs—never throw uncaught exceptions for calculation edge cases.
- **Bounded Scope**: Keep files domain-focused (e.g., `timeSlot.ts`, `maps.ts`). Never create catch-all junk files (`helpers.ts`, `common.ts`, `misc.ts`).

