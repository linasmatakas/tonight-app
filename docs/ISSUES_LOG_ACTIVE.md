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

## FEAT-006: Hardened Auth Sessions & Security Headers
- **Severity**: Enhancement
- **Area**: Backend / Auth & Security (`server.ts`, `server/auth.ts`, `server/routes/authRoutes.ts`)
- **Behavior**:
  - Auth tokens are currently random strings stored indefinitely in `db.tokens` with no expiration, and the server lacks hardened HTTP security headers and explicit CORS allowlisting.
- **Expected**:
  - Replace non-expiring in-memory tokens with expiring DB-backed sessions or signed JWTs (preferring `HttpOnly`, `SameSite`, `Secure` cookies for browser auth) with proper logout invalidation.
  - Add `helmet` security headers and strict origin-based CORS configuration for production.

## FEAT-007: API Rate Limiting for Auth, Places & Suggestions
- **Severity**: Enhancement
- **Area**: Backend / Abuse Protection (`server.ts`, `server/routes/authRoutes.ts`, `server/routes/placesRoutes.ts`, `server/routes/suggestionRoutes.ts`)
- **Behavior**:
  - Public endpoints that trigger emails, AI generation, geocoding, or OpenRouteService routing (`/api/auth/*`, `/api/places/*`, `/api/suggestions/*`) have no per-IP rate limiting.
- **Expected**:
  - Add `express-rate-limit` middleware with tailored windows/limits per route group (strictest on auth/verification and AI suggestions, moderate on places/routing) returning standard `429 Too Many Requests` JSON responses.

## FEAT-009: Direct Per-Endpoint Drizzle SQL Queries & Postgres-Generated IDs
- **Severity**: Enhancement
- **Area**: Backend / Persistence (`server/db/postgresAdapter.ts`, `server/db/schema.ts`, `server/routes/activityRoutes.ts`, `server/routes/authRoutes.ts`)
- **Behavior**:
  - `saveDb()` currently syncs the full in-memory snapshot to PostgreSQL on each mutation (`syncToPostgres`), and IDs are generated in memory via `getNextActivityId()` / `getNextUserId()`.
  - Full-snapshot sync causes write amplification, lacks multi-statement transaction atomicity, and limits deployment to a single server instance.
- **Expected**:
  - Replace snapshot `saveDb()` sync with direct per-endpoint Drizzle queries (`INSERT` / `UPDATE` / `DELETE` inside transactions) and PostgreSQL `IDENTITY` / `SERIAL` primary keys so mutations are atomic, O(1), and safe across multiple server instances.
