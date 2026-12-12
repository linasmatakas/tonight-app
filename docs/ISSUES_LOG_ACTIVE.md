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

## SEC-001: Server-Side Canonical City & Venue Geo Validation
- **Severity**: High / Security & Data Integrity
- **Area**: Backend / Places, Auth & Activities (`server/db/schema.ts`, `server/routes/authRoutes.ts`, `server/routes/activityRoutes.ts`, `server/services/placesService.ts`, `src/schemas/activities.ts`)
- **Behavior**:
  - `POST /api/auth/register`, `PUT /api/auth/profile`, and `POST /api/activities` only validate numeric coordinate bounds (`[-90, 90]` / `[-180, 180]`), allowing arbitrary mismatched `city` / `country` / `lat` / `lng` payloads (e.g. Paris coordinates labeled as Austin).
  - Different users selecting the same city across Open-Meteo, Photon, or averaged active-city queries can persist slightly different coordinates/regions.
  - `POST /api/activities` keeps defensive `if (!isHome && !cleanCity)` and nested `country` fallback checks because city-scoped plans trust client-sent city strings instead of canonical server data.
- **Expected**:
  - Introduce a canonical `cities` reference/cache table (or server-verified city resolver) so registration and city switches normalize to one canonical `{ city, region, country, lat, lng }` record shared by all users in that city and reject unverified/mismatched coordinates.
  - Enforce scope-conditional city requirements in `addActivityRequestSchema`, derive city-plan `city`/`region`/`country` from the authenticated user's canonical location, and reject venue `lat`/`lng` outside a reasonable radius of the city center (via `haversineDistanceMeters`).
- **Notes**:
  - Eliminates the defensive `cleanCity` guard and `country` ternary in `server/routes/activityRoutes.ts` once canonical location is server-owned.

## REFACTOR-011: Introduce Canonical `UserLocation` Interface & Narrow Member City Access
- **Severity**: Medium / Architecture
- **Area**: Shared Types / Auth / Places / Activities (`src/types/user.ts`, `src/types/city.ts`, `src/domains/places/store/useSelectedCity.ts`, `src/shell/useAuthSessionBridge.ts`, `src/domains/activities/`, `src/domains/places/`)
- **Behavior**:
  - `User` exposes 5 flat city fields (`city`, `cityRegion`, `cityCountry`, `cityLat`, `cityLng`) while `useSelectedCity` stores `CityOption | undefined` with optional `lat?`/`lng?`, forcing 24+ `selectedCity?` and coordinate guards across components even inside authenticated-only flows where location is guaranteed.
- **Expected**:
  - Define a strongly-typed `UserLocation` interface (`city`, `region`, `country`, `displayName`, `lat: number`, `lng: number` — all required) and expose it consistently on `User` / `useSelectedCity`.
  - Keep `undefined` strictly at guest-capable boundaries (`AppHeader`, `ScopeFilterBar`, `NotificationModal`, Worldwide/Home feed) and pass narrowed non-optional `UserLocation` into member-only forms and widgets (`AddActivityModal`, `CitySelectorModal`, `VenuePickerWithMap`, `useVenuePickerMap`, `buildAddActivityRequest`).

## REFACTOR-012: Normalize Strings Once at Zod Schema Boundaries
- **Severity**: Low / Tech Debt
- **Area**: Schemas / Routes / Forms (`src/schemas/common.ts`, `src/schemas/auth.ts`, `src/schemas/activities.ts`, `src/schemas/places.ts`, `server/routes/`, `src/domains/auth/ui/`)
- **Behavior**:
  - Route handlers and form submit callbacks perform 50+ redundant `.trim()` and `|| ''` checks on fields already trimmed by Zod, while some query/profile schemas omit `.trim()` and `LoginForm`/`RegisterForm` trim `password` inconsistently with `passwordSchema`.
- **Expected**:
  - Add reusable `trimmedString` and `optionalTrimmedString` (`""` → `undefined`) helpers in `src/schemas/common.ts` and apply them across all request, query, and form schemas.
  - Remove duplicate `.trim()` and `|| ''` coercions from route handlers and form submitters without altering password whitespace semantics.

## REFACTOR-013: Replace Loose API Error Code Strings with Shared Enums
- **Severity**: Low / Tech Debt
- **Area**: Shared Types / Activities / Auth (`src/types/activity.ts`, `src/types/user.ts`, `server/routes/activityRoutes.ts`, `server/routes/authRoutes.ts`, `src/domains/activities/state/useActivityFeedMutations.ts`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/auth/utils/authErrors.ts`)
- **Behavior**:
  - Server routes and client error mappers compare raw string literals (`'LIMIT_REACHED'`, `'ACTIVITY_EXPIRED'`, `'VERIFICATION_REQUIRED'`, `'VERIFICATION_EXPIRED'`, `'VERIFICATION_LOCKED'`, `'VERIFICATION_INVALID'`, `'VERIFICATION_NOT_FOUND'`), violating the zero-loose-literals invariant.
- **Expected**:
  - Define an `ActivityApiErrorCode` enum in `src/types/activity.ts` and complete `AuthErrorCode` in `src/types/user.ts`, replacing all string literals across server responses and client checks.

## REFACTOR-014: Simplify `useModal` & Extract Auth/City Gate Workflows
- **Severity**: Medium / Architecture
- **Area**: Shared UI Store / Shell / Auth / Places / Activities (`src/store/ui/useModal.ts`, `src/shell/ModalContainer.tsx`, `src/domains/auth/ui/AuthModal.tsx`, `src/domains/places/ui/CitySwitchConfirmModal.tsx`, `src/domains/places/ui/VenueMapModal.tsx`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/ui/ActivityDetailModal.tsx`, `src/domains/activities/ui/ScopeFilterBar.tsx`)
- **Behavior**:
  - `useModal.ts` orchestrates auth/city-switch business gates (`openAuthGate`, `openCitySwitchConfirm`, `detach*`, `cancel*`, `suspendedModal`, `afterAuth`, `afterConfirm`), forcing awkward `actionAuthSuccess` callback runners, `wasGuest` + `postAuthResult` closures in `useActivityActions`, repetitive `try / finally` busy-state blocks across modals, and a parallel `isGlobalModalOpen` hide hack in route-driven `ActivityDetailModal`.
- **Expected**:
  - Reduce `useModal` to a pure modal stack (`push`, `pop`, `replace`, `closeAll`) with a single generic `promptModal` primitive that preserves the shared backdrop across transitions (eliminating `afterAuth` callbacks while keeping zero close-flash).
  - Extract thin domain workflow helpers (`requireAuth`, `confirmCitySwitch`) so callers use linear `if (!(await requireAuth(...))) return;` control flow.
  - Unify `ActivityDetailModal` under the shared overlay host (removing `isGlobalModalOpen`) and extract a small `useAsyncBusy` helper to eliminate manual `try / finally` busy-flag boilerplate.

## REFACTOR-015: Centralize Keyboard `Escape` Handling with a LIFO Layer Stack
- **Severity**: Low / Architecture
- **Area**: Shared UI Hooks / Overlays / Map (`src/hooks/ui/useEscapeLayer.ts`, `src/ui/overlays/Modal.tsx`, `src/hooks/ui/useDropdownListbox.ts`, `src/domains/activities/ui/useDashboardMapInstance.ts`)
- **Behavior**:
  - `useDropdownListbox`, `Modal`, and fullscreen map each manage separate `Escape` listeners, requiring `event.defaultPrevented`, `useModal.getState().isDialogOpen`, and `document.querySelector('[role="dialog"][aria-modal="true"]')` workarounds to avoid double-closing.
- **Expected**:
  - Introduce a single LIFO `useEscapeLayer(enabled, handler)` hook backed by one `window` `keydown` listener that dispatches strictly to the top-most active layer (dropdown → modal → route modal → fullscreen map) and remove all DOM queries and cross-store `Escape` checks.

## REFACTOR-016: Replace Raw `try/catch` in `useTonightItinerary` with Shared `tryAsync`
- **Severity**: Low / Tech Debt
- **Area**: Activities Store (`src/domains/activities/store/useTonightItinerary.ts`)
- **Behavior**:
  - `resolveAvailableTonightSlot` wraps `queryClient.ensureQueryData(...)` in a raw `try / catch` block instead of using the project's shared `tryAsync` boundary wrapper.
- **Expected**:
  - Use `tryAsync` from `#shared/utils/result` in `resolveAvailableTonightSlot` (and audit other non-boundary `try / catch` blocks in `src/domains/**` for consistency).

## REFACTOR-017: Split & Deduplicate `activityCache.ts` with Unit Tests
- **Severity**: Medium / Maintainability
- **Area**: Activities Utils (`src/domains/activities/utils/activityCache.ts`)
- **Behavior**:
  - `activityCache.ts` has grown to ~700 lines, combining query keys, itinerary slot helpers, and 4 repeated feed/map/detail cache-traversal loops (`commitServerPlusOneCache`, `syncItineraryFlagsToFeedCache`, `clearViewerActivityFlags`, `applyOptimisticPlusOneCache`).
- **Expected**:
  - Deduplicate feed/map/detail traversal behind a single structurally-sharing `patchActivityAcrossCaches` helper and split the file by responsibility (`activityQueryKeys.ts`, `itinerarySlots.ts`, `activityCacheMutations.ts`).
  - Add unit tests covering optimistic `+1` rollback, server commit, solo-plan deletion, and viewer flag reset to guarantee zero regressions.
