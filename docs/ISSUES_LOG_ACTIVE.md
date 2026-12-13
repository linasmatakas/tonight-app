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

## BUG-018: `resolvePrompt` Can Dismiss Non-Prompt or Underlying Route Modals
- **Severity**: Medium
- **Area**: Shared UI / Modal Store (`src/store/ui/useModal.ts`)
- **Behavior**:
  - `resolvePrompt` calls `popTop(value, true)` unconditionally. If invoked after the prompt was already dismissed (or double-invoked), it pops the next non-prompt modal on `modalStack` or invokes `activeRouteModal?.onDismiss?.()`, closing an underlying route modal (e.g., `ActivityDetailModal`).
- **Expected**:
  - Guard `resolvePrompt` so it only pops when `modalStack.at(-1)?.isPrompt` is true (or target a specific prompt entry ID).

## BUG-019: `VenueMapModal` Async Continuation Can Fire After Unmount
- **Severity**: Medium
- **Area**: Places / Modals (`src/domains/places/ui/VenueMapModal.tsx`)
- **Behavior**:
  - `VenueMapModal` does not guard `onClose` while `isPreparingPlan` is true and lacks an `isMountedRef` check after `await resolveSlot()` and `await resolveCanonicalVenueCity(...)` in `actionPlanHere`. Closing the modal mid-request still opens `CitySwitchConfirmModal` or `AddActivityModal` after unmount.
- **Expected**:
  - Guard `onClose` while busy and bail out after async steps if unmounted (matching `VenuePickerWithMap.tsx`).

## BUG-020: `AppIntroGate` Allows Keyboard Focus Behind Intro Overlay
- **Severity**: Low
- **Area**: Intro / Accessibility (`src/domains/intro/ui/AppIntroGate.tsx`)
- **Behavior**:
  - While `showIntro` is `true`, the `{children}` wrapper applies `pointer-events-none` and `aria-hidden={showIntro}` but omits `inert`, allowing keyboard users to Tab into and activate controls in the live app behind the intro.
- **Expected**:
  - Add `inert={showIntro ? true : undefined}` to the `{children}` wrapper (matching `Modal.tsx`).

