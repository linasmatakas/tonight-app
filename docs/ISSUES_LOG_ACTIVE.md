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

## FEAT-003: Replace Hardcoded City Coordinates & Curated Place Data with Dynamic Geocoding
- **Severity**: Tech Debt / Enhancement
- **Area**: Places / Map (`src/data/venues.ts`, `server/services/activitySpatialService.ts`, `src/domains/activities/ui/TonightDashboardMap.tsx`, `src/domains/places/ui/VenueMapModal.tsx`, `src/domains/places/widgets/VenuePickerWithMap.tsx`)
- **Behavior**:
  - City map centers, fallback coordinates (`{ lat: 40.7128, lng: -74.006 }`), and curated venue suggestions rely on hardcoded static tables (`CITY_COORDINATES` and `CURATED_VENUES` in `src/data/venues.ts`).
  - Cities outside the hardcoded list (e.g., smaller towns with unpinned plans and no pinned sibling activities) cannot be resolved to viewport bounds on the Worldwide map and fall back to New York coordinates when centering.
- **Expected**:
  - Persist resolved city coordinates (`cityLat` / `cityLng` or a cached geocoded cities table on the server) whenever a city is selected or an activity is created, and serve venue suggestions dynamically from geocoding/places services rather than static client tables.
  - Remove `CITY_COORDINATES`, hardcoded New York coordinate fallbacks, and static `CURATED_VENUES` once backed by live geocoding + server-side caching.
- **Notes**:
  - Check `server/routes/placesRoutes.ts` (Nominatim/places proxy) as the natural place to cache city coordinates (`city` + `region` + `country` -> `{ lat, lng }`) so unpinned plans in any town worldwide are viewport-aware.

## FEAT-007: API Rate Limiting for Auth, Places & Suggestions
- **Severity**: Enhancement
- **Area**: Backend / Abuse Protection (`server.ts`, `server/routes/authRoutes.ts`, `server/routes/placesRoutes.ts`, `server/routes/suggestionRoutes.ts`)
- **Behavior**:
  - Public endpoints that trigger emails, AI generation, geocoding, or OpenRouteService routing (`/api/auth/*`, `/api/places/*`, `/api/suggestions/*`) have no per-IP rate limiting.
- **Expected**:
  - Add `express-rate-limit` middleware with tailored windows/limits per route group (strictest on auth/verification and AI suggestions, moderate on places/routing) returning standard `429 Too Many Requests` JSON responses.

## PERF-001: Push Feed & Map Activity Filtering, Sorting, and Pagination into SQL
- **Severity**: High / Performance
- **Area**: Backend / Persistence (`server/db/postgresAdapter.ts`, `server/routes/activityRoutes.ts`, `server/services/activitySpatialService.ts`)
- **Behavior**:
  - `listActivitiesBundle()` runs full-table `SELECT *` queries on `activities`, `activity_plus_ones`, and `users` on every `GET /api/activities` and `GET /api/activities/map` request, then filters, sorts, and paginates in Node memory.
- **Expected**:
  - Push `WHERE` filters (date/expiry cutoff, scope, city, category, timeWindow, search query, map bounding box), deterministic `ORDER BY` + keyset cursor, and `LIMIT` into Drizzle SQL queries, and only fetch `activity_plus_ones` and author `users` for the returned activity IDs.

## PERF-002: Throttle `touchSession` Sliding Expiry Writes in PostgreSQL
- **Severity**: Medium / Performance
- **Area**: Backend / Auth (`server/auth.ts`, `server/db/postgresAdapter.ts`)
- **Behavior**:
  - `getAuthenticatedUser()` executes `UPDATE sessions SET last_used_at = ..., expires_at = ...` on every authenticated request, turning read endpoints into database writes.
- **Expected**:
  - Only persist sliding session refreshes when `now - session.lastUsedAt` exceeds a threshold (e.g., 15 minutes), eliminating redundant session `UPDATE` writes on consecutive requests.

## PERF-003: Replace Full-Table `listUsers()` Scans with Targeted SQL Queries
- **Severity**: Medium / Performance
- **Area**: Backend / Auth & Notifications (`server/db/postgresAdapter.ts`, `server/routes/authRoutes.ts`, `server/services/notificationScheduler.ts`)
- **Behavior**:
  - Registration, profile updates, alias regeneration, and the 60-second notification scheduler all call `listUsers()` to load every user row into memory.
- **Expected**:
  - Use targeted `SELECT` / `EXISTS` queries (`WHERE LOWER(display_name) = ...` / `WHERE LOWER(anonymous_alias) = ...`) for uniqueness checks, and query only `WHERE notifications_enabled = true AND notification_settings IS NOT NULL` in `notificationScheduler.ts`.

## REFACTOR-010: Split `postgresAdapter.ts` into Domain Repositories & Extract `placesService.ts`
- **Severity**: Tech Debt / Maintainability
- **Area**: Backend / Architecture (`server/db/postgresAdapter.ts`, `server/routes/placesRoutes.ts`)
- **Behavior**:
  - `server/db/postgresAdapter.ts` (~950 lines) combines user, session, and activity persistence in one class, and `server/routes/placesRoutes.ts` (~735 lines) mixes Express routing with Nominatim/Overpass HTTP proxy and caching logic.
- **Expected**:
  - Split `postgresAdapter.ts` into focused repository modules under `server/db/repositories/` (`users.ts`, `sessions.ts`, `activities.ts`) sharing a pooled Drizzle client, and extract external places proxy/caching logic from `placesRoutes.ts` into `server/services/placesService.ts`.
