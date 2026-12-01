# Resolved Issues Log

Archive of resolved bugs moved from [ISSUES_LOG_ACTIVE.md](./ISSUES_LOG_ACTIVE.md).

## REFACTOR-001: Centralize Mobile Breakpoint Detection for Conditional Rendering
- **Severity**: Enhancement
- **Area**: Shared UI / Responsive (`src/hooks/ui/useBreakpoint.ts`, `src/types/ui.ts`, `src/shell/AppFooter.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`)
- **Resolution**:
  - Added strongly-typed `Breakpoint` enum (`SM`, `MD`, `LG`, `XL`) aligned to Tailwind CSS v4 defaults in `src/types/ui.ts`.
  - Added shared `useBreakpoint` (`useSyncExternalStore` + `window.matchMedia`) and `matchesBreakpoint` helper in `src/hooks/ui/useBreakpoint.ts` (re-exported via `#shared/hooks/ui`).
  - Refactored `AppFooter` to conditionally render a single `NeonStreetArt` and `PalmCoveArt` DOM tree using `useBreakpoint(Breakpoint.MD)` instead of duplicating SVGs with CSS hide/show classes.
  - Replaced inline `window.matchMedia('(min-width: 640px)')` check in `TonightItineraryHero` with `matchesBreakpoint(Breakpoint.SM)`.
