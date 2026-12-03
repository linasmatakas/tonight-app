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

## BUG-002: Opening Activity Detail Dialog Scrolls Feed to Top
- **Severity**: Medium
- **Area**: Activities / Routing & Overlays (`src/domains/activities/ui/ActivityCard.tsx`, `src/domains/activities/ui/ActivityDetailModal.tsx`, `src/domains/activities/ui/routes.ts`)
- **Behavior**:
  - Clicking an activity card after scrolling down the feed opens the activity detail route dialog, but resets the background page scroll position to the top.
- **Expected**:
  - Opening and closing the activity detail dialog preserves the user's current scroll position in the feed.
- **Notes**:
  - Check TanStack Router `<Link resetScroll={false}>` on the activity detail trigger in `ActivityCard.tsx` (and `navigate({ ..., resetScroll: false })` on modal close in `ActivityDetailModal.tsx`) as well as modal scroll-lock behavior in `src/ui/overlays/Modal.tsx`.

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
