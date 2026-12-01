# Active Issues Log

Open bugs and deferred follow-up fixes. Move resolved entries to [ISSUES_LOG_RESOLVED.md](./ISSUES_LOG_RESOLVED.md) once fixed.

## BUG-001: Spurious `401 GET /api/activities/my-tonight` on Sign Out
- **Severity**: Low
- **Area**: Auth / Activities (`src/shell/AppWorkspace.tsx`, `src/domains/activities/store/useTonightItinerary.ts`)
- **Repro**:
  1. Sign in as any user (e.g. Example User 1).
  2. Open the profile modal and click **Sign Out**.
  3. Observe network requests: `GET /api/activities/my-tonight?userDate=...` fires and returns `401 Unauthorized`.
- **Root Cause**:
  - `subscribeAuthIdentity` in `src/shell/AppWorkspace.tsx` calls `appQueryClient.invalidateQueries()` synchronously when auth identity changes on logout, before React re-renders `useTonightItinerary` with `enabled: !authLoading && isAuthenticated` (`false`). TanStack Query therefore refetches the still-mounted protected `/my-tonight` query without a bearer token.
- **Suggested Fix**:
  - Cancel/remove protected user queries (e.g. `my-tonight`) on logout before invalidating public feed queries, or defer invalidation / guard `queryFn` when unauthenticated.

## FEAT-001: Add Undo Action Button to Activity Delete Toast
- **Severity**: Enhancement
- **Area**: Activities / Toasts (`src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/utils/activityFeedback.ts`)
- **Behavior**:
  - Deleting or freeing a plan from the tonight itinerary shows an info toast (`Plan deleted` / `Slot freed`) with no way to undo an accidental removal.
- **Expected**:
  - The delete confirmation toast includes an **Undo** action button (using existing `ToastOptions.action`) that restores the removed plan into its previous slot (re-creating or re-joining when `keptForOthers` is `true`, or deferring server deletion until the toast expires).
- **Notes**:
  - `ToastOptions.action` (`{ label, onClick }`) is already supported in `src/types/toast.ts` and `src/ui/overlays/Toast.tsx`; `dispatchFeedback` in `useActivityActions.ts` needs to forward `action` options to `triggerToast`.
  - Handle edge cases: slot already occupied before undo is clicked, repeated clicks on Undo, and restoring `keptForOthers` plans (re-toggle `+1`) vs. owner-deleted plans (restore full activity fields + original slot).

## REFACTOR-001: Centralize Mobile Breakpoint Detection for Conditional Rendering
- **Severity**: Enhancement
- **Area**: Shared UI / Responsive (`src/hooks/`, `src/shell/AppFooter.tsx`, and any responsive components duplicating DOM with CSS hide/show)
- **Behavior**:
  - Responsive components that change layout structure between mobile and desktop (e.g., `AppFooter` rendering `NeonStreetArt` and `PalmCoveArt` twice with `hidden md:flex` and `md:hidden`) duplicate DOM nodes and rely on CSS hiding instead of conditional rendering.
- **Expected**:
  - Provide a single shared breakpoint/mobile-mode hook (e.g., `useIsMobile` / `useBreakpoint` backed by `window.matchMedia` aligned to Tailwind breakpoints) so components needing JS-aware mobile state or distinct mobile/desktop markup can conditionally render a single DOM tree rather than duplicating and hiding elements.
- **Notes**:
  - Keep pure CSS layout shifts (`flex-col md:flex-row`, spacing, grid columns) in Tailwind; use the shared hook when layout requires distinct JSX trees, avoiding duplicate SVG/DOM trees or when JS logic depends on mobile mode.
