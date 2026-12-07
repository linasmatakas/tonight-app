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

## FEAT-004: Realistic Street Walking Routes & 15-Minute Walk Isochrone Area
- **Severity**: Enhancement
- **Area**: Map / Routing (`src/domains/activities/utils/mapCrawlLayer.ts`, `src/domains/activities/ui/TonightDashboardMap.tsx`, `server/routes/placesRoutes.ts`)
- **Behavior**:
  - The Night Crawl route currently connects locked-in stops with straight-line dashed polylines and estimates walk time from straight-line Haversine distance.
  - The 15-minute walk halo around a selected pin renders a uniform 1.2 km geometric circle rather than accounting for real street grids, rivers, bridges, or barriers.
- **Expected**:
  - Route Night Crawl legs along actual pedestrian streets (e.g., via a server-proxied OSRM / OpenRouteService / Valhalla walking directions endpoint with caching) and display real routed walking distance and duration on each leg.
  - Replace or augment the 1.2 km walk circle with a true 15-minute pedestrian isochrone polygon reflecting real walkable reach from the selected venue.
- **Notes**:
  - Keep the straight-line polyline and 1.2 km circle as an instant fallback while routing/isochrone data loads or when the external routing provider is unavailable.


