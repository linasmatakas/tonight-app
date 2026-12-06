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

## BUG-007: `bun run lint:all` Fails Out of the Box on `.agents/hooks.json`
- **Severity**: Low
- **Area**: Tooling / Formatting (`.agents/hooks.json`, `.prettierrc`)
- **Behavior**:
  - `.agents/hooks.json` has CRLF (`\r\n`) line endings, failing `prettier --check .` (and `bun run lint:all`) since `.prettierrc` enforces `"endOfLine": "lf"`.
- **Expected**:
  - Normalize `.agents/hooks.json` to LF line endings (or ignore `.agents/` in `.prettierignore` if externally managed) so `bun run lint:all` passes cleanly.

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

## REFACTOR-006: Tokenize `src/styles/neon.css` & Clean Up `FeedWaveDock` Sizing / Inline Styles
- **Severity**: Low
- **Area**: Styling / Theme (`src/styles/neon.css`, `src/styles/animations.css`, `src/domains/activities/ui/FeedWaveDock.tsx`)
- **Behavior**:
  - `src/styles/neon.css` hardcodes raw `rgba(...)` values instead of referencing CSS custom properties from `src/styles/theme.css`.
  - `FeedWaveDock.tsx` relies on coupled arbitrary pixel widths (`316/360`, `320/364`, `332/376`) and inline `style={{ animationDuration, animationPlayState }}` for 2 speeds × 2 play states, and cassette/reel animations are not covered by `prefers-reduced-motion`.
- **Expected**:
  - Derive neon utility colors from `theme.css` tokens (e.g. `color-mix(in srgb, var(--color-accent-fill) ...)`), replace coupled magic widths with container-relative sizing, replace inline animation styles with CSS classes/variants, and honor `prefers-reduced-motion` for `.animate-cassette-tape` and `CassetteReelRing`.


