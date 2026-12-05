# Active Issues Log

Open bugs and deferred follow-up fixes. Move resolved entries to [ISSUES_LOG_RESOLVED.md](./ISSUES_LOG_RESOLVED.md) once fixed.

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

## FEAT-002: Live "New Plans Available" Pill for Feed Updates
- **Severity**: Enhancement
- **Area**: Activities / Feed (`server/routes/activityRoutes.ts`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/ui/MainFeed.tsx`)
- **Behavior**:
  - Newly posted plans from other users do not surface automatically while a user is browsing or scrolling through paginated waves until a manual refresh, filter switch, or stale refetch occurs.
- **Expected**:
  - Detect newly posted plans matching the active filter in the background (lightweight polling every 30–60s or SSE `since` check) without shifting the current scroll position.
  - Display a floating neon pill at the top of the feed (e.g., `↑ 3 new plans tonight`) that scrolls to top and refreshes wave 1 when clicked.
- **Notes**:
  - Avoid auto-prepending cards while scrolled down to prevent layout jumps; pause background checks when the tab is hidden (`document.visibilityState`).

## BUG-003: Mobile Tooltip Clearance & Back-to-Top Tooltip Anchor Offset
- **Severity**: Low
- **Area**: UI / Overlays (`src/ui/overlays/Tooltip.tsx`, `src/domains/activities/ui/BackToTopButton.tsx`)
- **Behavior**:
  - On mobile touch long-press, tooltips render with the desktop `8px` gap (`TOP` / `BOTTOM`), which places the bubble too close to the user's finger.
  - The `"Back to top"` tooltip (`TooltipPlacement.LEFT`) appears to originate from the button center instead of cleanly off the button's outer edge.
- **Expected**:
  - Use a larger touch-clearance gap (for both `TOP` and `BOTTOM` placements) when opened via touch long-press so the tooltip sits clearly visible above/below the finger.
  - Anchor the `"Back to top"` tooltip cleanly from the button's edge (check `Tooltip` `LEFT` placement / `BackToTopButton` wrapper dimensions & collision clamping near the right viewport edge).
- **Notes**:
  - Track touch-triggered open state in `Tooltip.tsx` (e.g. via `useTouchLongPress` callback) to apply a larger `gap` (e.g. `24px–32px`) on touch vs. `8px` on mouse/keyboard.
  - Inspect `triggerRect` and horizontal clamping in `Tooltip.tsx` for `TooltipPlacement.LEFT` on fixed corner triggers like `BackToTopButton`.

## BUG-006: Stale 1-Frame Wait State & Unexpected Prefetch Reveal in `useFeedWaveReveal`
- **Severity**: Medium
- **Area**: Activities / Feed Waves (`src/domains/activities/state/useFeedWaveReveal.ts`)
- **Behavior**:
  - `waveBaseline` and `revealedWavesState` reset synchronously during render when `contextKey` changes, whereas `isWaitingForReveal` resets in a `useEffect`, allowing `isLoadingNextWave` / `revealError` to bleed for 1 render frame across filter changes.
  - Returning from Map view to Grid view after a background prefetch resets `revealedWavesState.count` to `activityWaves.length`, unexpectedly revealing the unrequested prefetched wave.
- **Expected**:
  - Reset wait state synchronously alongside `contextKey` transitions (no 1-frame bleed) and keep unrevealed prefetched waves hidden when returning from Map view.

## BUG-007: `bun run lint:all` Fails Out of the Box on `.agents/hooks.json`
- **Severity**: Low
- **Area**: Tooling / Formatting (`.agents/hooks.json`, `.prettierrc`)
- **Behavior**:
  - `.agents/hooks.json` has CRLF (`\r\n`) line endings, failing `prettier --check .` (and `bun run lint:all`) since `.prettierrc` enforces `"endOfLine": "lf"`.
- **Expected**:
  - Normalize `.agents/hooks.json` to LF line endings (or ignore `.agents/` in `.prettierignore` if externally managed) so `bun run lint:all` passes cleanly.

## BUG-008: Missing Loading & Retry States on Tonight Itinerary and Feed
- **Severity**: Medium
- **Area**: Activities / Queries (`src/domains/activities/ui/TonightItineraryHero.tsx`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/ui/MainFeed.tsx`, `src/domains/activities/state/useActivitiesFeed.ts`)
- **Behavior**:
  - `TonightItineraryHero` never renders a loading skeleton; during initial fetch it displays 3 clickable empty `"Add a Plan"` slots until real plans pop in.
  - Clicking **Retry** on itinerary failure or **Try Again** on feed failure gives no loading feedback (`isPending` remains `false` in TanStack Query `error` state while `isFetching` is ignored), allowing repeat clicks to abort and restart the request.
- **Expected**:
  - Render slot skeletons while the itinerary is loading initially, and expose/bind `isFetching` (or `isRefetching`) to disable and show loading spinners on both Retry buttons while a retry is in flight.

## BUG-009: Wave Error State Too Subtle & Lacks Explicit Failure Feedback
- **Severity**: Medium
- **Area**: Activities / Feed Waves (`src/domains/activities/ui/FeedWaveDock.tsx`, `src/domains/activities/state/useFeedWaveReveal.ts`, `src/domains/activities/ui/MainFeed.tsx`)
- **Behavior**:
  - Wave load errors are clipped to a single truncated `text-micro` line inside the fixed-width cassette window with an icon-only retry reel button.
  - Because `fetchMore` errors are muted globally to keep background prefetches quiet, explicit user-triggered wave loads and retries show no toast or clear confirmation when a retry fails again.
- **Expected**:
  - Keep silent background prefetches quiet, but surface explicit wave-load / retry failures clearly (e.g., an error toast on explicit failure plus a more readable error/retry affordance on the dock).

## BUG-010: Map View Swallows Feed Loading and Error States
- **Severity**: Medium
- **Area**: Activities / Map (`src/domains/activities/ui/MainFeed.tsx`)
- **Behavior**:
  - `view === FeedViewMode.MAP` renders `<TonightDashboardMap>` before the `loading` and `loadError` branches, showing an empty map (`0 venue pins`) with no loader, error notice, or Retry action when the feed is slow or fails.
- **Expected**:
  - Render the feed loading skeleton and error/retry state consistently across both Grid and Map views.

## BUG-011: Activity Detail Modal Treats Network Errors as "Not Found" & Wipes Cached Card
- **Severity**: Medium
- **Area**: Activities / Detail Modal (`src/domains/activities/state/useActivityDetail.ts`, `src/domains/activities/ui/ActivityDetailModal.tsx`)
- **Behavior**:
  - `isNotFound` is `!isValidId || query.isError`, so transient network/5xx errors claim the plan was removed and provide no Retry button.
  - Because `initialDataUpdatedAt: () => 0` forces a background refetch on open, if that refetch fails it replaces an already-loaded card from feed cache with the `"We couldn't find this tonight plan"` screen and also triggers the global `"Could not refresh data"` toast.
- **Expected**:
  - Differentiate true `404` / invalid ID from network/server failures (offering Retry for transient errors), and keep cached `activity` visible when a background refresh fails instead of replacing it with an empty error state.

## BUG-012: In-Flight Dedupe on `Free` / `+1` Fires Fake Success Toasts & Lacks Pending UI
- **Severity**: Medium
- **Area**: Activities / Mutations (`src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/ui/TonightSlotCard.tsx`)
- **Behavior**:
  - Clicking **Free** or **+1** a second time while throttled/held hits `pendingDeleteIdsRef` / `pendingPlusOneIdsRef` and immediately resolves `{ ok: true, ... }`, causing `useActivityActions` to fire premature success toasts even if the request later fails.
  - `FilledSlotCard`’s **Free** button never binds `deletingActivityId` to a loading/disabled state, and `deleteActivity` waits for both `DELETE` and `refreshActivities()` before settling.
- **Expected**:
  - Return a distinct no-op / already-in-flight result (or share the in-flight promise) so duplicate clicks never dispatch fake toasts, and bind `deletingActivityId` to disable/spin the **Free** button while deletion is pending.

## BUG-013: Failed `+1` Rollback Refetches Instead of Restoring Snapshot & Double-Toasts
- **Severity**: Medium
- **Area**: Activities / Mutations (`src/domains/activities/state/useActivitiesFeed.ts`)
- **Behavior**:
  - Unlike `moveSlotMutation`, a failed `togglePlusOne` rolls back by calling `await refreshActivities()`, leaving the optimistic `"I'm in"` state stuck under slow/offline conditions and firing a second global `"Could not refresh data"` toast when that fallback refetch fails.
- **Expected**:
  - Snapshot affected feed/detail/itinerary cache entries before applying optimistic `+1` updates and restore those snapshots synchronously on error.

## BUG-014: Map Preview Card Stays Stale After `+1`
- **Severity**: Low
- **Area**: Activities / Map (`src/domains/activities/ui/TonightDashboardMap.tsx`)
- **Behavior**:
  - `selectedActivity` is stored as a copied `Activity` object in `useState` rather than derived by ID from `activities`, so clicking **+1 I'm in** inside the floating map preview updates the pin behind it while the preview card's button and count never update.
- **Expected**:
  - Store `selectedActivityId` and derive `selectedActivity` from `activities` so optimistic and server updates reflect immediately in the preview card.

## BUG-015: Silent Error Swallowing in Places Search & Transient Auth Hydration
- **Severity**: Low
- **Area**: Places / Auth (`src/domains/places/state/usePlacesSearch.ts`, `src/domains/places/ui/CitySelectorModal.tsx`, `src/domains/places/widgets/VenuePickerWithMap.tsx`, `src/domains/auth/store/useAuth.ts`)
- **Behavior**:
  - Failed city autocomplete silently falls back to `POPULAR_CITIES` under `"Autocompleted Results"`; failed live venue search silently returns `[]` with no error notice.
  - Transient 5xx/network failures during `/api/auth/me` hydration preserve the auth token in `localStorage` but leave the UI silently in guest mode with no notice or retry path short of a full page reload.
- **Expected**:
  - Surface lightweight inline error/retry states for failed city autocomplete and live venue search, and expose a recoverable session-retry notice when auth hydration fails transiently.

## REFACTOR-002: Reuse Shared `Result` / `trySync` in `server/utils/activityCursor.ts`
- **Severity**: Low
- **Area**: Server / Activities (`server/utils/activityCursor.ts`, `src/utils/result.ts`)
- **Behavior**:
  - `activityCursor.ts` defines its own duplicate `CursorDecodeResult` union and uses an ad-hoc `try/catch` around `JSON.parse`, contradicting the `docs/ARCHITECTURE.md` Result invariant.
- **Expected**:
  - Replace the local result type and raw `try/catch` with `Result`, `trySync`, `ok`, and `err` from `#shared/utils/result`.

## REFACTOR-003: Remove Browser Global Defaults from Column 4 `src/utils/viewport.ts`
- **Severity**: Low
- **Area**: Shared Utilities (`src/utils/viewport.ts`)
- **Behavior**:
  - `isRectOffscreen` reads `window.innerWidth` and `window.innerHeight` in default parameter expressions, coupling a Column 4 pure utility to browser globals.
- **Expected**:
  - Keep `src/utils/viewport.ts` pure by requiring explicit viewport dimensions from callers (or wrapping viewport reads inside `src/hooks/ui/`).

## REFACTOR-004: Derive Feed Dock & Wave Context Keys from Canonical Query Key in `MainFeed`
- **Severity**: Low
- **Area**: Activities / Feed (`src/domains/activities/ui/MainFeed.tsx`, `src/domains/activities/state/useActivitiesFeed.ts`)
- **Behavior**:
  - `MainFeed.tsx` manually concatenates `feedDockKey` and `gridContextKey` from individual filter fields, duplicating `buildActivitiesFeedQueryKey` and risking silent drift if new filters are added.
- **Expected**:
  - Derive or expose a single canonical context key from `useActivitiesFeed` / `buildActivitiesFeedQueryKey` for both `FeedWaveDock` and `useFeedWaveReveal`.

## REFACTOR-005: Decouple `CategoryFilterRail` Offscreen Detection from Internal ARIA Selectors
- **Severity**: Low
- **Area**: Activities / Filter UI (`src/domains/activities/ui/CategoryFilterRail.tsx`, `src/domains/activities/ui/ScopeFilterBar.tsx`)
- **Behavior**:
  - `measureRailEdgeState` queries `rail.querySelector('[aria-checked="true"], [aria-selected="true"], [aria-pressed="true"]')`, tightly coupling edge glow detection to `SelectableGroup`'s internal ARIA attributes and relying on `ScopeFilterBar` passing `activeCategory` inside `layoutKey`.
- **Expected**:
  - Locate the active option via an explicit contract (such as a typed `data-*` attribute or ref/index contract) instead of probing generic ARIA attributes.

## REFACTOR-006: Tokenize `src/styles/neon.css` & Clean Up `FeedWaveDock` Sizing / Inline Styles
- **Severity**: Low
- **Area**: Styling / Theme (`src/styles/neon.css`, `src/styles/animations.css`, `src/domains/activities/ui/FeedWaveDock.tsx`)
- **Behavior**:
  - `src/styles/neon.css` hardcodes raw `rgba(...)` values instead of referencing CSS custom properties from `src/styles/theme.css`.
  - `FeedWaveDock.tsx` relies on coupled arbitrary pixel widths (`316/360`, `320/364`, `332/376`) and inline `style={{ animationDuration, animationPlayState }}` for 2 speeds × 2 play states, and cassette/reel animations are not covered by `prefers-reduced-motion`.
- **Expected**:
  - Derive neon utility colors from `theme.css` tokens (e.g. `color-mix(in srgb, var(--color-accent-fill) ...)`), replace coupled magic widths with container-relative sizing, replace inline animation styles with CSS classes/variants, and honor `prefers-reduced-motion` for `.animate-cassette-tape` and `CassetteReelRing`.

## REFACTOR-007: Standardize Feed Wave Loading Page Size to 12 Everywhere
- **Severity**: Enhancement
- **Area**: Activities / Feed Pagination (`src/domains/activities/utils/feedWaveConfig.ts`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/state/useActivitiesFeed.ts`)
- **Behavior**:
  - Feed waves currently split page size by viewport (`8` on mobile, `12` on desktop), fragmenting React Query cache keys across breakpoints.
- **Expected**:
  - Standardize wave loading to `12` items per wave across all viewports and remove the separate mobile page size constant and breakpoint branching in `useActivitiesFeedView`.

## REFACTOR-008: Replace Motion-Driven Settle Timer in `useWaveCountdown` Elegantly
- **Severity**: Low
- **Area**: Activities / Feed Waves (`src/domains/activities/ui/useWaveCountdown.ts`, `src/domains/activities/ui/useWaveExpand.ts`)
- **Behavior**:
  - `useWaveCountdown.ts` calls `motion/react`'s `animate(0, 1, { duration: 0.26, onComplete })` purely as a delay timer with no visual target or `MotionValue`, while `useWaveExpand.ts` coordinates the same settle window with raw `window.setTimeout`.
- **Expected**:
  - Remove the misuse of `motion` as a timer and handle wave-settle timing declaratively/elegantly (e.g., via actual transition completion / event callback or a clean dedicated timing primitive rather than scattering raw `setTimeout` calls inside hook logic).

