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

## BUG-002: Opening Activity Detail Dialog Scrolls Feed to Top
- **Severity**: Medium
- **Area**: Activities / Routing & Overlays (`src/domains/activities/ui/ActivityCard.tsx`, `src/domains/activities/ui/ActivityDetailModal.tsx`, `src/ui/overlays/Modal.tsx`)
- **Resolution**:
  - Added `resetScroll={false}` to the activity detail `<Link>` in `ActivityCard.tsx` and `resetScroll: false` to the close `navigate()` call in `ActivityDetailModal.tsx`.
  - Updated `Modal.tsx` focus restoration on unmount/close to call `previouslyFocused.focus({ preventScroll: true })` so restoring focus never shifts scroll position.

## BUG-005: `useBreakpoint` Re-subscribes `matchMedia` Listener on Every Render
- **Severity**: Low
- **Area**: Shared UI Store (`src/store/ui/useViewport.ts`, `src/shell/AppHeader.tsx`, `src/shell/AppFooter.tsx`, `src/domains/activities/ui/ScopeFilterBar.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/ui/useWaveCountdown.ts`)
- **Resolution**:
  - Replaced per-component `useBreakpoint` subscriptions with a single global Zustand store (`src/store/ui/useViewport.ts`) backed by one shared set of `window.matchMedia` listeners (`VIEWPORT_QUERIES`), supporting primitive selectors (`useViewport((s) => s.isDesktop)`) and imperative reads (`useViewport.getState().isMobile`).
  - Unified all responsive JS consumers (`AppHeader`, `AppFooter`, `ScopeFilterBar`, `TonightItineraryHero`, `useActivityActions`, `useWaveCountdown`) onto `{ isMobile, isTablet, isDesktop }` and removed the redundant `Breakpoint` enum and `useBreakpoint.ts`.

## BUG-004: Silent Wave Prefetch Failures Fire Global Error Toast
- **Severity**: Medium
- **Area**: Shell / Shared Utilities (`src/shell/queryClient.ts`, `src/utils/queryError.ts`)
- **Resolution**:
  - Updated `isBackgroundQueryError` in `src/utils/queryError.ts` and `QueryCache.onError` in `src/shell/queryClient.ts` to inspect `Boolean(query.state.fetchMeta?.fetchMore)` so infinite next/previous page fetches are excluded from the global `"Could not refresh data"` error toast.
  - Silent `prefetchNextWave` failures now stay completely quiet, explicit wave load errors render solely inside `FeedWaveDock`, and genuine background refetch failures while stale data is visible continue to trigger the global toast.
