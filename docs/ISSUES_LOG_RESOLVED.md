# Resolved Issues Log

Archive of resolved bugs moved from [ISSUES_LOG_ACTIVE.md](./ISSUES_LOG_ACTIVE.md).

## BUG-001: Spurious `401 GET /api/activities/my-tonight` on Sign Out
- **Severity**: Low
- **Area**: Auth / Activities (`src/domains/auth/store/useAuth.ts`, `src/shell/AppWorkspace.tsx`)
- **Resolution**:
  - Updated `subscribeAuthIdentity` in `src/domains/auth/store/useAuth.ts` to report `{ accountChanged }` (true on login, logout, or account switch; false on in-place display name/alias updates).
  - Updated `AppWorkspace.tsx` to cancel and remove cached queries (`cancelQueries` + `removeQueries`) when `accountChanged` is true, preventing synchronous refetch of protected `/my-tonight` queries during logout while still invalidating active queries on in-place profile/alias updates.

## REFACTOR-001: Centralize Mobile Breakpoint Detection for Conditional Rendering
- **Severity**: Enhancement
- **Area**: Shared UI / Responsive (`src/hooks/ui/useBreakpoint.ts`, `src/types/ui.ts`, `src/shell/AppFooter.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`)
- **Resolution**:
  - Added strongly-typed `Breakpoint` enum (`SM`, `MD`, `LG`, `XL`) aligned to Tailwind CSS v4 defaults in `src/types/ui.ts`.
  - Added shared `useBreakpoint` (`useSyncExternalStore` + `window.matchMedia`) and `matchesBreakpoint` helper in `src/hooks/ui/useBreakpoint.ts` (re-exported via `#shared/hooks/ui`).
  - Refactored `AppFooter` to conditionally render a single `NeonStreetArt` and `PalmCoveArt` DOM tree using `useBreakpoint(Breakpoint.MD)` instead of duplicating SVGs with CSS hide/show classes.
  - Replaced inline `window.matchMedia('(min-width: 640px)')` check in `TonightItineraryHero` with `matchesBreakpoint(Breakpoint.SM)`.
