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

## BUG-008: Missing Loading & Retry States on Tonight Itinerary and Feed
- **Severity**: Medium
- **Area**: Activities / Queries (`src/domains/activities/ui/TonightItineraryHero.tsx`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/ui/MainFeed.tsx`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/ui/EmptyState.tsx`)
- **Resolution**:
  - Added optional `isLoading` and `disabled` props to `EmptyStateAction` in `src/ui/EmptyState.tsx` and forwarded them to the primary `Button`.
  - Exposed `isFetching` from both `useTonightItinerary` and `useActivitiesFeed`, rendered 3 layout-preserving slot skeletons in `TonightItineraryHero` during initial load, and bound `isLoading={isFetching}` with `"Retrying..."` feedback on both the itinerary Retry and feed Try Again buttons.

## BUG-010: Map View Swallows Feed Loading and Error States
- **Severity**: Medium
- **Area**: Activities / Map (`src/domains/activities/ui/MainFeed.tsx`)
- **Resolution**:
  - Moved the `loading` and `loadError` branches ahead of `view === FeedViewMode.MAP` in `MainFeed.tsx`, rendering a map-sized skeleton while loading and the shared error/retry `EmptyState` on failure across both Grid and Map views.

## BUG-011: Activity Detail Modal Treats Network Errors as "Not Found" & Wipes Cached Card
- **Severity**: Medium
- **Area**: Activities / Detail Modal (`src/domains/activities/state/useActivityDetail.ts`, `src/domains/activities/ui/ActivityDetailModal.tsx`)
- **Resolution**:
  - Updated `useActivityDetail` to throw the underlying `ApiError` directly, treat `isNotFound` strictly as invalid ID or HTTP `404`, and resolve transient non-404 errors via `resolveLoadError` (preserving already-cached `activity` cards if a background refresh fails).
  - Updated `ActivityDetailModal` to render a distinct transient-error `EmptyState` with a spinning **Try Again** button (`isFetching`) and secondary **Back to Tonight Feed** action while reserving `"We couldn't find this tonight plan"` for genuine 404/invalid IDs.

## BUG-012: In-Flight Dedupe on `Free` / `+1` Fires Fake Success Toasts & Lacks Pending UI
- **Severity**: Medium
- **Area**: Activities / Mutations (`src/domains/activities/utils/activityFeedback.ts`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/ui/TonightSlotCard.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`)
- **Resolution**:
  - Added `ActivityMutationErrorCode.IN_FLIGHT` and returned empty feedback from `resolveTogglePlusOneFeedback`, `resolveDeleteActivityFeedback`, and `resolveMoveSlotFeedback` so deduplicated repeat clicks while throttled/held never dispatch fake toasts.
  - Added a `mutationKey` on `deleteActivityMutation` with a scoped `useDeletingActivityIds()` hook (`useMutationState`) consumed directly by `TonightItineraryHero`, bound `isDeleting` to spin/disable `FilledSlotCard`'s **Free** button and move controls, and switched post-delete `refreshActivities()` to non-blocking background invalidation.

## BUG-013: Failed `+1` Rollback Refetches Instead of Restoring Snapshot & Double-Toasts
- **Severity**: Medium
- **Area**: Activities / Mutations (`src/domains/activities/utils/activityCache.ts`, `src/domains/activities/state/useActivitiesFeed.ts`)
- **Resolution**:
  - Encapsulated feed, detail, and itinerary cache snapshotting, optimistic `+1` application, synchronous rollback, and server commit inside `applyOptimisticPlusOneCache` in `src/domains/activities/utils/activityCache.ts`, eliminating the fallback `refreshActivities()` refetch and duplicate error toasts on failure.
  - Switched post-success itinerary invalidation to non-blocking so confirmation toasts resolve immediately after the mutation succeeds.

## BUG-014: Map Preview Card Stays Stale After `+1`
- **Severity**: Low
- **Area**: Activities / Map (`src/domains/activities/ui/TonightDashboardMap.tsx`)
- **Resolution**:
  - Replaced the copied `selectedActivity` state object with `selectedActivityId` derived from `activities`, keeping the floating map preview card's `+1` button and count in sync with optimistic and server updates without resetting map bounds.

## BUG-006: Stale 1-Frame Wait State & Unexpected Prefetch Reveal in `useFeedWaveReveal`
- **Severity**: Medium
- **Area**: Activities / Feed Waves (`src/domains/activities/state/useFeedWaveReveal.ts`, `src/domains/activities/ui/MainFeed.tsx`)
- **Resolution**:
  - Consolidated `revealedCount`, `animateFromWaveIndex`, `isWaitingForReveal`, `isWaveExpanding`, and `lastGridActive` into a single `WaveRevealState` keyed on the canonical `feedContextKey`, resetting synchronously during render on filter changes to eliminate 1-frame wait/error bleed.
  - Preserved `revealedCount` across Map ↔ Grid view toggles while advancing `animateFromWaveIndex` on Grid return so already-revealed waves render immediately at full height without exposing unrequested prefetched waves.

## BUG-009: Wave Error State Too Subtle & Lacks Explicit Failure Feedback
- **Severity**: Medium
- **Area**: Activities / Feed Waves (`src/domains/activities/ui/FeedWaveDock.tsx`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/state/useFeedWaveReveal.ts`, `src/domains/activities/ui/MainFeed.tsx`)
- **Resolution**:
  - Wrapped `fetchNextPage` in `useActivitiesFeed` (`cancelRefetch: false`) to return a typed `Result<void, string>` and invoked `onRevealError` directly from `revealNextWave` in `useFeedWaveReveal`, keeping silent background prefetches quiet while every explicit wave failure and failed retry fires an error toast (`Couldn’t load next wave`) without effect/counter bookkeeping.
  - Upgraded `FeedWaveDock`'s `FeedWaveStatus.ERROR` presentation with a danger top indicator bar, `ring-danger-line` cassette window highlight, concise unclipped `Load failed · Tap retry` danger copy (with full error on hover), and danger-styled right reel retry button.

## REFACTOR-004: Derive Feed Dock & Wave Context Keys from Canonical Query Key in `MainFeed`
- **Severity**: Low
- **Area**: Activities / Feed (`src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/ui/MainFeed.tsx`)
- **Resolution**:
  - Exposed a single canonical `feedContextKey` derived from `useFeedQueryKey` (excluding `pageSize`) in `useActivitiesFeed` and removed manual `feedDockKey` / `gridContextKey` string concatenation from `MainFeed.tsx`.

## REFACTOR-007: Standardize Feed Wave Loading Page Size to 12 Everywhere
- **Severity**: Enhancement
- **Area**: Activities / Feed Pagination (`src/domains/activities/utils/feedWaveConfig.ts`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/ui/useActivityActions.ts`)
- **Resolution**:
  - Replaced `FEED_WAVE_PAGE_SIZE_MOBILE` / `FEED_WAVE_PAGE_SIZE_DESKTOP` with a single `FEED_WAVE_PAGE_SIZE = 12` constant and removed viewport-based page-size branching in `useActivitiesFeedView`.

## REFACTOR-008: Replace Motion-Driven Settle Timer in `useWaveCountdown` Elegantly
- **Severity**: Low
- **Area**: Activities / Feed Waves (`src/domains/activities/ui/useWaveCountdown.ts`, `src/domains/activities/ui/useWaveExpand.ts`, `src/domains/activities/ui/FeedWaveList.tsx`, `src/domains/activities/utils/feedWaveConfig.ts`)
- **Resolution**:
  - Removed the `animate(0, 1, ...)` dummy timer and `FEED_WAVE_TIMING.DOCK_SETTLE_MS` from `useWaveCountdown.ts`, arming the countdown directly from `isDockInView && !isWaveExpanding`.
  - Updated `useWaveExpand.ts` and `FeedWaveList.tsx` to settle on the actual `grid-template-rows` `onTransitionEnd` event (with immediate reduced-motion settle and a cleaned-up fallback timer) and notify `useFeedWaveReveal` when the latest expanding wave settles.

## REFACTOR-009: Lift Itinerary & Activity Action Hooks Out of `ActivityCard`
- **Severity**: Medium
- **Area**: Activities / Feed Performance (`src/domains/activities/ui/ActivityCard.tsx`, `src/domains/activities/ui/FeedWaveList.tsx`, `src/domains/activities/ui/ActivityDetailModal.tsx`, `src/domains/activities/state/useActivitiesFeed.ts`, `src/domains/activities/utils/activityCache.ts`)
- **Resolution**:
  - Lifted `useTonightItinerary()`, `useActivityActions()`, and `useAuth()` out of `ActivityCard` to its two callers (`FeedWaveList` and `ActivityDetailModal`), passing `isDoingThis`, `canPlanMore`, `isAuthenticated`, and `onTogglePlusOne` into `React.memo(ActivityCard)` with O(1) lookup helpers (`buildTonightItineraryLookup` / `isActivityInTonightItinerary`) and unmount cleanup for local feedback timers.
  - Replaced per-hook `pendingPlusOneIdsRef` with a shared `PLUS_ONE_MUTATION_KEY` check against `queryClient.getMutationCache()` so `+1` in-flight deduplication is shared across feed cards, map preview, and detail modal.

## REFACTOR-005: Decouple `CategoryFilterRail` Offscreen Detection from Internal ARIA Selectors
- **Severity**: Low
- **Area**: Activities / Filter UI (`src/ui/forms/SelectableGroup.tsx`, `src/domains/activities/ui/CategoryFilterRail.tsx`, `src/domains/activities/ui/ScopeFilterBar.tsx`)
- **Resolution**:
  - Exposed an explicit `onActiveOptionChange` callback on `SelectableGroup` notified via `useLayoutEffect` whenever `options` or the bound `value` changes, replacing ARIA attribute `querySelector` probing in `CategoryFilterRail`.
  - Removed the `layoutKey` prop and unused `activeCategory` form subscription in `ScopeFilterBar`.

## BUG-003: Mobile Tooltip Clearance & Back-to-Top Tooltip Anchor Offset
- **Severity**: Low
- **Area**: UI / Overlays (`src/ui/overlays/Tooltip.tsx`, `src/domains/activities/ui/BackToTopButton.tsx`)
- **Resolution**:
  - Measured untransformed `offsetWidth`/`offsetHeight` in `Tooltip.tsx` (eliminating the `scale-80` width shrink that shifted `TooltipPlacement.LEFT` into the button center on `BackToTopButton`) and initialized `effectivePlacement` from the requested placement so entrance transform origins align cleanly.
  - Applied a `28px` touch clearance gap (`TOUCH_TOOLTIP_GAP_PX`) when triggered via `useTouchLongPress` (vs. `8px` for pointer/keyboard), and disabled `BackToTopButton`'s tooltip when hidden (`disabled={!visible}`) with automatic dismissal on disable.

## BUG-007: `bun run lint:all` Fails Out of the Box on `.agents/hooks.json`
- **Severity**: Low
- **Area**: Tooling / Formatting (`.agents/hooks.json`)
- **Resolution**:
  - Normalized `.agents/hooks.json` from CRLF to LF line endings so `prettier --check .` and `bun run lint:all` pass cleanly out of the box.

## REFACTOR-002: Reuse Shared `Result` / `trySync` in `server/utils/activityCursor.ts`
- **Severity**: Low
- **Area**: Server / Activities (`server/utils/activityCursor.ts`)
- **Resolution**:
  - Removed the duplicate `CursorDecodeResult` union and raw `try/catch` in `server/utils/activityCursor.ts`, switching `decodeActivityCursor` to `Result`, `trySync`, `ok`, and `err` from `#shared/utils/result`.

## REFACTOR-003: Remove Browser Global Defaults from Column 4 `src/utils/viewport.ts`
- **Severity**: Low
- **Area**: Shared Utilities (`src/utils/viewport.ts`, `src/ui/overlays/Tooltip.tsx`)
- **Resolution**:
  - Removed `window.innerWidth` / `window.innerHeight` default parameters from `isRectOffscreen` in `src/utils/viewport.ts` so it remains a pure Column 4 utility, and passed explicit viewport dimensions from `Tooltip.tsx`.

## REFACTOR-006: Tokenize `src/styles/neon.css` & Clean Up `FeedWaveDock` Sizing / Inline Styles
- **Severity**: Low
- **Area**: Styling / Theme (`src/styles/neon.css`, `src/styles/animations.css`, `src/domains/activities/ui/FeedWaveDock.tsx`)
- **Resolution**:
  - Replaced all hardcoded `rgba(...)` values in `src/styles/neon.css` with `color-mix(in srgb, ...)` expressions derived from `src/styles/theme.css` tokens.
  - Added CSS utilities (`animate-cassette-tape-fast`, `animate-cassette-reel`, `animate-cassette-reel-fast`, `animate-paused`) with `prefers-reduced-motion: reduce` support in `src/styles/animations.css`.
  - Removed inline animation `style` objects and coupled pixel widths in `FeedWaveDock.tsx` by anchoring the cassette shell, contact shadow, and wet reel bounce lights inside a single sized container.

## BUG-015: Silent Error Swallowing in Places Search & Transient Auth Hydration
- **Severity**: Low
- **Area**: Places / Auth (`src/domains/places/state/usePlacesSearch.ts`, `src/ui/forms/Autocomplete.tsx`, `src/ui/forms/DropdownListbox.tsx`, `src/domains/places/ui/CitySelectorModal.tsx`, `src/domains/places/ui/LocationSearchBar.tsx`, `src/domains/places/widgets/VenuePickerWithMap.tsx`, `src/domains/auth/store/useAuth.ts`, `src/shell/useAuthSessionBridge.ts`)
- **Resolution**:
  - Exposed `error` (via `resolveLoadError`) and `refetch` from `useCityAutocomplete` and `useVenueSearch` in `usePlacesSearch.ts`, removing the silent `POPULAR_CITIES` fallback when a typed city search fails or returns empty.
  - Added reusable `searchError` / `onRetrySearch` support to `Autocomplete` (`DropdownListbox.statusBanner`), wiring compact inline retry states into `LocationSearchBar`, `VenuePickerWithMap`, and `CitySelectorModal`.
  - Updated `hydrateSession` in `useAuth.ts` to return a `Result<void, string>` on transient 5xx/network `/api/auth/me` failures and extracted `useAuthSessionBridge.ts` to trigger a StrictMode-safe warning toast with a **Retry** action alongside auth-to-cache synchronization.


## FEAT-004: Realistic Street Walking Routes & 15-Minute Walk Isochrone Area
- **Severity**: Enhancement
- **Area**: Map / Routing (`server/services/openRouteService.ts`, `server/routes/placesRoutes.ts`, `src/domains/activities/state/useMapRouting.ts`, `src/domains/activities/utils/mapCrawlLayer.ts`, `src/domains/activities/ui/TonightDashboardMap.tsx`)
- **Resolution**:
  - Added cached server-side OpenRouteService proxy (`POST /api/places/walking-route` and `GET /api/places/walk-isochrone`) powered by `OPENROUTESERVICE_API_KEY`, with bounded 24h in-memory caching and graceful fallback when unset or unavailable.
  - Wired `useWalkingRoute` and `useWalkIsochrone` into `TonightDashboardMap` so Night Crawl renders actual pedestrian street routes with real leg distances/durations and the 15-minute walk halo renders a true street-network isochrone polygon (falling back cleanly to straight lines and the 1.2 km circle while loading or unconfigured).

## FEAT-008: Centralized Express Error Middleware, Structured Logging & DB Health Check
- **Severity**: Enhancement
- **Area**: Backend / Observability (`server.ts`, `server/middleware/requestLogger.ts`, `server/middleware/errorMiddleware.ts`, `server/routes/systemRoutes.ts`, `src/schemas/system.ts`)
- **Resolution**:
  - Added `apiRequestLogger` middleware emitting structured `/api/*` timing logs with `X-Request-Id` headers (JSON logs in production, concise lines in dev, never logging bodies/tokens).
  - Added `apiNotFoundMiddleware` (JSON 404 for unknown `/api/*` paths) and `globalErrorMiddleware` (JSON 400 for malformed JSON bodies, typed `HttpError` handling, and safe 500 JSON responses that hide internal details/stack traces in production).
  - Enhanced `GET /api/health` to report strongly-typed `status`, `uptimeSeconds`, and `storage` (`mode` + `ok`) readiness.

## FEAT-005: PostgreSQL Persistence with Neon & Drizzle ORM
- **Severity**: Enhancement
- **Area**: Backend / Persistence (`drizzle.config.ts`, `drizzle/`, `server/db/schema.ts`, `server/db/postgresAdapter.ts`, `server/db/jsonAdapter.ts`, `server/db/migrate.ts`, `server/db/seedPostgres.ts`, `server/db.ts`, `server.ts`, `server/routes/systemRoutes.ts`, `docs/DATABASE.md`)
- **Resolution**:
  - Added normalized PostgreSQL schema (`users`, `activities`, `activity_plus_ones`, `user_slots`, `sessions`) using Drizzle ORM (`drizzle-orm` + `@neondatabase/serverless` + `drizzle-kit`) and generated the initial versioned SQL migration under `drizzle/`.
  - Isolated legacy/demo file persistence into `server/db/jsonAdapter.ts` and Postgres persistence into `server/db/postgresAdapter.ts` behind a thin `server/db.ts` facade.
  - Wired automatic Drizzle migrations on `initDatabase()`, serialized Postgres sync on `saveDb()`, graceful `flushDatabase()` on shutdown, live `SELECT 1` liveness ping in `GET /api/health`, `db:generate` / `db:migrate` / `db:push` / `db:seed` scripts, and documented the schema & deployment workflow in `docs/DATABASE.md`.

## FEAT-006: Hardened Auth Sessions & Security Headers
- **Severity**: Enhancement
- **Area**: Backend / Auth & Security (`server.ts`, `server/auth.ts`, `server/routes/authRoutes.ts`, `server/middleware/securityMiddleware.ts`)
- **Resolution**:
  - Persisted expiring sessions (`createSession` / `invalidateSession` + expired-session pruning) via `saveDb()` so sessions survive server restarts in Neon PostgreSQL.
  - Added `HttpOnly`, `SameSite=Lax` (`Secure` in production) session cookies (`tonight_session`) set on login/register and cleared on logout, with `extractSessionToken` supporting both `HttpOnly` cookies and `Authorization: Bearer` headers.
  - Added zero-dependency `securityHeadersMiddleware` (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, production `HSTS`, disabled `X-Powered-By`, `trust proxy`) and `strictCorsMiddleware` allowlisting `CORS_ALLOWED_ORIGINS` / `APP_URL`.

## FEAT-009: Direct Per-Endpoint Drizzle SQL Queries & Postgres-Generated IDs
- **Severity**: Enhancement
- **Area**: Backend / Persistence (`server/db/schema.ts`, `drizzle/0001_identity_primary_keys.sql`, `server/db/storeTypes.ts`, `server/db/postgresAdapter.ts`, `server/db/jsonStore.ts`, `server/db.ts`, `server/auth.ts`, `server/middleware/contractMiddleware.ts`, `server/routes/activityRoutes.ts`, `server/routes/authRoutes.ts`, `server/routes/suggestionRoutes.ts`, `server/services/notificationScheduler.ts`)
- **Resolution**:
  - Converted `users.id` and `activities.id` in `server/db/schema.ts` to PostgreSQL `GENERATED BY DEFAULT AS IDENTITY` primary keys and generated Drizzle migration `drizzle/0001_identity_primary_keys.sql` (including `setval` sequence synchronization for existing rows).
  - Introduced a unified `PersistenceStore` contract (`server/db/storeTypes.ts`) backed by `PostgresPersistenceStore` (`Pool` + `drizzle-orm/neon-serverless` with interactive ACID `orm.transaction(...)` mutations and O(1) queries) and `JsonPersistenceStore` (`server/db/jsonStore.ts`) for the zero-setup local JSON fallback.
  - Replaced all runtime `saveDb()`, `syncToPostgres()`, `getNextUserId()`, and `getNextActivityId()` calls across `server/auth.ts`, `server/middleware/contractMiddleware.ts`, `server/routes/*`, `server/services/notificationScheduler.ts`, and `server.ts` (`closeDatabase()`).
  - Added unit test coverage in `server/db/persistenceStore.test.ts` verifying both `JsonPersistenceStore` and `PostgresPersistenceStore`.

## FEAT-007: API Rate Limiting for Auth, Places & Suggestions
- **Severity**: Enhancement
- **Area**: Backend / Abuse Protection (`server/middleware/rateLimitMiddleware.ts`, `server/middleware/rateLimitMiddleware.test.ts`, `server/registerApiRoutes.ts`)
- **Resolution**:
  - Added zero-dependency bounded per-IP fixed-window rate limiter (`createRateLimiter`) emitting `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After` headers with standard `429 Too Many Requests` JSON responses.
  - Mounted tailored limits in `server/registerApiRoutes.ts`: 5 req / 15 min on `/api/auth/send-verification`, 15 req / 15 min on `/api/auth/login`, `/api/auth/register`, and `/api/suggestions/generate`, and 60 req / 1 min on `/api/places/*`.

## PERF-002: Throttle `touchSession` Sliding Expiry Writes in PostgreSQL
- **Severity**: Medium / Performance
- **Area**: Backend / Auth (`server/auth.ts`, `server/auth.test.ts`)
- **Resolution**:
  - Added a 15-minute throttle window (`SESSION_TOUCH_INTERVAL_MS`) in `getAuthenticatedUser()` so `UPDATE sessions` only fires when `now - session.lastUsedAt >= 15 min`, eliminating redundant write queries on consecutive authenticated reads.

## PERF-003: Replace Full-Table `listUsers()` Scans with Targeted SQL Queries
- **Severity**: Medium / Performance
- **Area**: Backend / Auth & Notifications (`server/db/postgresAdapter.ts`, `server/utils/aliases.ts`, `server/routes/authRoutes.ts`, `server/services/notificationScheduler.ts`)
- **Resolution**:
  - Replaced `listUsers()` with targeted SQL methods (`findNameConflict`, `findTakenNames`, `listNotificationSubscribers`, `countNotificationSubscribers`) and updated alias generation, profile validation, and the 60-second notification scheduler to avoid loading full user tables.

## REFACTOR-010: Split `postgresAdapter.ts` into Domain Repositories & Extract `placesService.ts`
- **Severity**: Tech Debt / Maintainability
- **Area**: Backend / Architecture (`server/db/client.ts`, `server/db/postgresAdapter.ts`, `server/db/repositories/usersRepo.ts`, `server/db/repositories/sessionsRepo.ts`, `server/db/repositories/activitiesRepo.ts`, `server/services/placesService.ts`, `server/routes/placesRoutes.ts`)
- **Resolution**:
  - Extracted shared Drizzle pool creation, migration runner, and row mappers into `server/db/client.ts`, split persistence into `UsersRepository`, `SessionsRepository`, and `ActivitiesRepository` under `server/db/repositories/`, and slimmed `server/db/postgresAdapter.ts` into a 42-line composition facade.
  - Extracted Google Places / Photon OSM / Nominatim HTTP proxy, curated city list, and city search ranking from `server/routes/placesRoutes.ts` into `server/services/placesService.ts`, reducing `placesRoutes.ts` from 735 lines to 47 lines of thin Express contract bindings.

## PERF-001: Push Feed & Map Activity Filtering, Sorting, and Pagination into SQL
- **Severity**: High / Performance
- **Area**: Backend / Persistence (`server/db/repositories/activitiesRepo.ts`, `server/db/storeTypes.ts`, `server/routes/activityRoutes.ts`, `server/utils/activityCursor.ts`)
- **Resolution**:
  - Replaced full-table `listBundle()` scans with SQL-level `queryFeed()` and `queryMapCandidates()` in `ActivitiesRepository`, pushing date/expiry cutoff, scope, city, category (including relax/cozy alias), timeWindow, ILIKE search, map bounding box, deterministic `ORDER BY`, tuple keyset cursor predicates, and `LIMIT (limit + 1)` directly into PostgreSQL.
  - Scoped `activity_plus_ones` and author `users` lookups strictly to returned page/candidate IDs (and skipped `activity_plus_ones` queries completely for anonymous visitors).
  - Removed `listBundle()` and unused `compareActivitiesBySort`, and added unit tests in `server/db/persistenceStore.test.ts`.

## FEAT-003 & FEAT-010: Dynamic Active Cities, Account City Sync & Removal of Hardcoded Venue/City Data
- **Severity**: Enhancement / Tech Debt
- **Area**: Places / Auth / Activities (`server/db/schema.ts`, `server/db/migrations/0002_user_city_coords.sql`, `server/db/repositories/activitiesReadRepo.ts`, `server/services/placesService.ts`, `src/domains/places/`, `src/shell/useAuthSessionBridge.ts`)
- **Resolution**:
  - Removed hardcoded `src/data/venues.ts` (`CITY_COORDINATES` & `CURATED_VENUES`), `VenueCuratedChips.tsx`, `cityMetadata.ts`, `SupportedCity`, `POPULAR_CITIES`, and `CURATED_CITIES_AUTOCOMPLETE`.
  - Added `city_region`, `city_country`, `city_lat`, and `city_lng` to `users` (`0002_user_city_coords.sql`) and wired bidirectional `selectedCity` <-> account sync in `useAuthSessionBridge.ts` + `useSelectedCity.ts`.
  - Added `ActivitiesReadRepository.listActiveCities()` so `GET /api/places/cities` returns live active cities with averaged coordinates and plan counts on empty queries.

## SEC-001: Server-Side Canonical City & Venue Geo Validation
- **Severity**: High / Security & Data Integrity
- **Area**: Backend / Places, Auth & Activities (`server/utils/cityToken.ts`, `server/routes/placesRoutes.ts`, `server/routes/authRoutes.ts`, `server/routes/activityRoutes.ts`, `server/db/repositories/usersRepo.ts`, `server/db/repositories/activitiesReadRepo.ts`, `src/schemas/auth.ts`, `src/schemas/activities.ts`, `src/domains/places/store/useSelectedCity.ts`, `src/domains/places/ui/VenueMapModal.tsx`, `src/domains/auth/ui/RegisterForm.tsx`)
- **Resolution**:
  - Added HMAC-SHA256 `signCityToken` / `verifyCityToken` and `isVenueWithinCityRadius` (80 km metro limit) in `server/utils/cityToken.ts` with unit tests in `server/utils/cityToken.test.ts`.
  - Signed every `CityOption` returned by `GET /api/places/cities-autocomplete` and replaced client-supplied `city`/`cityRegion`/`cityCountry`/`cityLat`/`cityLng` fields on `POST /api/auth/register` and `PUT /api/auth/profile` with a single verified `cityToken`.
  - Added `UsersRepository.findCanonicalCity()` and updated `ActivitiesReadRepository.listActiveCities()` to group by `(city, country)` and snap active city coordinates to canonical member city centers so all users in the same city persist identical coordinates.
  - Removed client-supplied `city`/`region`/`country` from `POST /api/activities` (`addActivityRequestSchema`, `AddActivityRequest`, `buildAddActivityRequest`, `adoptIdea`, `SuggestionsModal`), derived city metadata directly from the authenticated user, enforced paired finite `lat`/`lng` coordinates, and rejected venues outside the user's city metro radius.

## REFACTOR-011: Introduce Canonical `UserLocation` Interface & Narrow Member City Access
- **Severity**: Medium / Architecture
- **Area**: Shared Types / Auth / Places / Activities (`src/types/city.ts`, `src/types/user.ts`, `src/types/modal.ts`, `src/schemas/common.ts`, `src/schemas/places.ts`, `src/schemas/auth.ts`, `server/db/client.ts`, `server/routes/activityRoutes.ts`, `server/services/notificationScheduler.ts`, `src/domains/places/`, `src/domains/activities/`, `src/shell/useAuthSessionBridge.ts`)
- **Resolution**:
  - Defined the canonical `UserLocation` interface (`city`, `region`, `country`, `displayName`, `lat`, `lng` — all required) in `src/types/city.ts` and `userLocationSchema` in `src/schemas/common.ts`, extended `CityOption` from `UserLocation` with required `cityToken`, and replaced the 5 flat city fields on `User` (`src/types/user.ts` / `src/schemas/auth.ts`) with `location: UserLocation` (mapped from existing DB columns in `server/db/client.ts` with zero schema changes).
  - Updated `useSelectedCity` to hold `UserLocation | undefined` and simplified `useAuthSessionBridge` to hydrate directly from `user?.location`.
  - Narrowed member-only widgets (`VenuePickerWithMap`, `useVenuePickerMap`, `CitySwitchConfirmModal`) to require non-optional `UserLocation`, removed redundant coordinate/optional checks across `VenueMapModal`, `HexItineraryMinimap`, `useDashboardMapInstance`, `AppHeader`, `ScopeFilterBar`, and `RegisterForm`, and passed `city` directly into `MatchingPlanNotice`.

## REFACTOR-012: Normalize Strings Once at Zod Schema Boundaries
- **Severity**: Low / Tech Debt
- **Area**: Schemas / Routes / Forms (`src/schemas/common.ts`, `src/schemas/auth.ts`, `src/schemas/activities.ts`, `src/schemas/places.ts`, `src/schemas/suggestions.ts`, `src/schemas/routes.ts`, `server/routes/`, `src/domains/auth/ui/`, `src/domains/activities/utils/activityForm.ts`)
- **Resolution**:
  - Added reusable `trimmedString`, `optionalTrimmedString` (normalizing blank strings to `undefined` while preserving Zod v4 JSON Schema `minLength`/`maxLength` metadata), and `trimmedEmail` helpers in `src/schemas/common.ts` and applied them across auth, activity, places, suggestions, and URL route schemas.
  - Removed duplicate `.trim()` and `|| ''` coercions from `authRoutes.ts`, `activityRoutes.ts`, `placesRoutes.ts`, `suggestionRoutes.ts`, `LoginForm.tsx`, `RegisterForm.tsx`, `UserProfileView.tsx`, and `activityForm.ts`, and stopped trimming passwords in `LoginForm`/`RegisterForm` so password whitespace semantics stay consistent with `passwordSchema`.

## REFACTOR-013: Replace Loose API Error Code Strings with Shared Enums
- **Severity**: Low / Tech Debt
- **Area**: Shared Types / Activities / Auth (`src/types/activity.ts`, `src/types/user.ts`, `server/routes/activityRoutes.ts`, `server/routes/authRoutes.ts`, `src/domains/activities/state/useActivityFeedMutations.ts`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/auth/utils/authErrors.ts`)
- **Resolution**:
  - Added `ActivityApiErrorCode` (`LIMIT_REACHED`, `ACTIVITY_EXPIRED`) in `src/types/activity.ts` and completed `AuthErrorCode` in `src/types/user.ts` with all backend verification codes (`VERIFICATION_REQUIRED`, `VERIFICATION_EXPIRED`, `VERIFICATION_LOCKED`, `VERIFICATION_INVALID`, `VERIFICATION_NOT_FOUND`), tightening `AuthErrorPayload.code` to `AuthErrorCode`.
  - Replaced all loose error-code string literals and the loose `'register'` purpose literal across `activityRoutes.ts`, `authRoutes.ts`, `useActivityFeedMutations.ts`, `useTonightItinerary.ts`, and `authErrors.ts`.

## REFACTOR-016: Replace Raw `try/catch` in `useTonightItinerary` with Shared `tryAsync`
- **Severity**: Low / Tech Debt
- **Area**: Activities / Auth / Places (`src/domains/activities/store/useTonightItinerary.ts`, `src/domains/auth/ui/AuthModal.tsx`, `src/domains/places/ui/CitySwitchConfirmModal.tsx`)
- **Resolution**:
  - Replaced the raw `try/catch` in `resolveAvailableTonightSlot` with `tryAsync` from `#shared/utils/result` and migrated the remaining two `try/catch` blocks in `src/domains/**` (`AuthModal.tsx` and `CitySwitchConfirmModal.tsx`) onto `tryAsync`.

## BUG-016 & REFACTOR-017: Fix Post-Create Feed Cache Crash & Split `activityCache.ts` with Unit Tests
- **Severity**: High / Maintainability
- **Area**: Activities Utils & Store (`src/domains/activities/utils/activityQueryKeys.ts`, `src/domains/activities/utils/itinerarySlots.ts`, `src/domains/activities/utils/activityCacheMutations.ts`, `src/domains/activities/utils/activityCacheMutations.test.ts`, `src/domains/activities/store/useTonightItinerary.ts`)
- **Resolution**:
  - Split the 700-line `activityCache.ts` into three focused modules (`activityQueryKeys.ts`, `itinerarySlots.ts`, `activityCacheMutations.ts`) and deduplicated all 4 feed/map/detail cache update flows behind a single structurally-sharing `patchActivityAcrossCaches` helper.
  - Fixed `BUG-016` by typing the cached feed query key tuple (`ActivitiesFeedQueryKeyParams`), parsing serialized `filters.category` via `parseCategoryFilterList`, scoping city filtering to `ScopeFilter.CITY`, and replacing the unsafe `queryKey[2]` cast in `useTonightItinerary.ts` with `prependActivityToMatchingFeeds`.
  - Added unit tests in `activityCacheMutations.test.ts` covering post-create feed matching, optimistic `+1` rollback and structural sharing, server commit, solo-plan deletion, itinerary sync, viewer flag reset, and itinerary slot helpers.

## REFACTOR-015: Centralize Keyboard `Escape` Handling with a LIFO Layer Stack
- **Severity**: Low / Architecture
- **Area**: Shared UI Hooks / Overlays / Shell / Activities (`src/hooks/ui/useEscapeLayer.ts`, `src/hooks/ui/useEscapeLayer.test.tsx`, `src/hooks/ui/useDropdownListbox.ts`, `src/ui/overlays/Modal.tsx`, `src/ui/overlays/Tooltip.tsx`, `src/shell/ModalSkeleton.tsx`, `src/domains/activities/ui/useDashboardMapInstance.ts`, `src/domains/activities/ui/HexItineraryMinimap.tsx`)
- **Resolution**:
  - Introduced `useEscapeLayer(enabled, onEscape)` in `src/hooks/ui/useEscapeLayer.ts` backed by a single lazy `window` `keydown` listener and a LIFO overlay stack so each `Escape` keypress dispatches strictly to the top-most active layer (dropdown / tooltip -> modal -> route modal -> fullscreen map / hex minimap).
  - Migrated `Modal`, `ModalSkeleton`, `useDropdownListbox`, `Tooltip`, `useDashboardMapInstance`, and `HexItineraryMinimap` onto `useEscapeLayer`, removing `e.defaultPrevented`, `useModal.getState().isDialogOpen`, and `document.querySelector('[role="dialog"][aria-modal="true"]')` workarounds.
  - Added unit tests in `src/hooks/ui/useEscapeLayer.test.tsx` verifying LIFO ordering, dynamic enable/disable priority, handler updates without reordering, and cleanup.

## REFACTOR-014: Simplify `useModal` & Extract Auth/City Gate Workflows
- **Severity**: Medium / Architecture
- **Area**: Shared UI Store / Shell / Auth / Places / Activities / Suggestions / Notifications (`src/store/ui/useModal.ts`, `src/store/ui/useModal.test.ts`, `src/types/modal.ts`, `src/hooks/ui/useAsyncBusy.ts`, `src/shell/ModalContainer.tsx`, `src/shell/modalRegistry.ts`, `src/domains/auth/widgets/requireAuth.ts`, `src/domains/auth/ui/AuthModal.tsx`, `src/domains/auth/ui/LoginForm.tsx`, `src/domains/places/ui/confirmCitySwitch.ts`, `src/domains/places/ui/CitySwitchConfirmModal.tsx`, `src/domains/places/ui/VenueMapModal.tsx`, `src/domains/activities/ui/ActivityDetailModal.tsx`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/ui/MainFeed.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`, `src/domains/activities/ui/ScopeFilterBar.tsx`, `src/domains/activities/ui/MatchingPlanNotice.tsx`, `src/domains/suggestions/ui/SuggestionsModal.tsx`, `src/domains/notifications/ui/NotificationModal.tsx`)
- **Resolution**:
  - Reduced `useModal` to three minimal pairs (`openModal`/`closeModal` for normal modals, `promptModal`/`resolvePrompt` for stacked workflow prompts, and `registerRouteModal`/`unregisterRouteModal` for URL route-driven dialogs), removing all domain-specific gate methods (`openAuthGate`, `openCitySwitchConfirm`, `detach*`, `cancel*`, `suspendedModal`, `gateId`, `afterAuth`, `afterConfirm`) and clearing orphaned overlays when a route dialog unmounts.
  - Extracted `requireAuth` (`src/domains/auth/widgets/requireAuth.ts`, re-exported from `#domains/auth`) and `confirmCitySwitch` (`src/domains/places/ui/confirmCitySwitch.ts`), flattening `AuthModal`, `CitySwitchConfirmModal`, `useActivityActions`, `MainFeed`, `TonightItineraryHero`, `ScopeFilterBar`, `SuggestionsModal`, `VenueMapModal`, and `NotificationModal` to linear `async/await` control flow.
  - Unified route-driven `ActivityDetailModal` under `ModalContainer` via `ModalType.ACTIVITY_DETAIL` + `ActivityDetailModalDialog` (eliminating the parallel `isGlobalModalOpen` hide hack), extracted `useAsyncBusy` (`src/hooks/ui/useAsyncBusy.ts`) to replace manual `try / finally` busy-flag boilerplate in `LoginForm`, `VenueMapModal`, `CitySwitchConfirmModal`, and `MatchingPlanNotice`, and added unit tests in `src/store/ui/useModal.test.ts`.

## BUG-017 & PERF-004: Key Canonical City Lookups by Region, Use `DISTINCT ON` in `listActiveCities`, and Enforce `signCityToken` Bounds
- **Severity**: High / Performance
- **Area**: Server / Places (`server/db/repositories/usersRepo.ts`, `server/routes/authRoutes.ts`, `server/db/repositories/activitiesReadRepo.ts`, `server/utils/cityToken.ts`, `server/utils/cityToken.test.ts`, `src/domains/places/ui/CitySelectorModal.tsx`)
- **Resolution**:
  - Updated `findCanonicalCity` in `usersRepo.ts` and its callers in `authRoutes.ts` to match `(city, region, country)` so same-name cities in different regions of the same country (e.g., Portland, ME vs Portland, OR) never collide or overwrite coordinates.
  - Updated `listActiveCities` in `activitiesReadRepo.ts` to group activities by `(city, region, country)` and query `users` with `selectDistinctOn([city, region, country])` ordered by `id ASC` so Postgres returns one canonical row per city instead of scanning all matching user rows into memory.
  - Updated `signCityToken` in `cityToken.ts` to clamp `city`/`region`/`country` to 80 chars and validate against `verifiedCityPayloadSchema` before signing (with a regression test in `cityToken.test.ts`), and updated `CitySelectorModal.tsx` to use `isSameCityLocation`.

## BUG-018, BUG-019 & BUG-020: Harden `resolvePrompt`, `VenueMapModal` Async Lifecycle, and `AppIntroGate` Focus Containment
- **Severity**: Medium / Accessibility
- **Area**: Shared UI / Places / Intro (`src/store/ui/useModal.ts`, `src/store/ui/useModal.test.ts`, `src/domains/places/ui/VenueMapModal.tsx`, `src/domains/intro/ui/AppIntroGate.tsx`)
- **Resolution**:
  - Upgraded `resolvePrompt(value, entryId?)` in `useModal.ts` to resolve by specific prompt `entryId` (mirroring `closeModal(entryId?)`) while guarding `isPrompt`, wired a bound `onResolve` prop through `ModalContainer.tsx` and `BaseModalProps`, and migrated `AuthModal.tsx` and `CitySwitchConfirmModal.tsx` off direct `useModal` calls (with unit test coverage in `useModal.test.ts`).
  - Guarded `VenueMapModal` `onClose` while `isPreparingPlan` is active and added `isMountedRef` checks after each async step in `actionPlanHere` so unmounted continuations never open follow-up modals or toasts.
  - Added `inert={showIntro ? true : undefined}` to the `{children}` viewport wrapper in `AppIntroGate.tsx` to block keyboard Tab focus from leaking into the live app while the intro overlay is active.

## FEAT-011: Password Reset & Passwordless Email-Code Login
- **Severity**: Enhancement
- **Area**: Auth (`src/types/user.ts`, `src/types/modal.ts`, `src/schemas/auth.ts`, `server/db/repositories/usersRepo.ts`, `server/db/repositories/sessionsRepo.ts`, `server/registerApiRoutes.ts`, `server/routes/authRoutes.ts`, `src/domains/auth/services/authApi.ts`, `src/domains/auth/store/useAuth.ts`, `src/domains/auth/ui/SendVerificationCodeRow.tsx`, `src/domains/auth/ui/LoginForm.tsx`, `src/domains/auth/ui/ResetPasswordForm.tsx`, `src/domains/auth/ui/RegisterForm.tsx`, `src/domains/auth/ui/AuthModal.tsx`, `src/domains/auth/utils/authSchemas.test.ts`)
- **Resolution**:
  - Extended `VerificationPurpose` with `LOGIN_CODE` and `RESET_PASSWORD`, scoped server verification codes by `${purpose}:${email}` via a shared `checkVerificationCode` helper, returned indistinguishable responses for unknown emails to prevent account enumeration, tailored Resend email copy per purpose, and mounted `authCredentialsRateLimiter` on `/api/auth/login-code` and `/api/auth/reset-password`.
  - Added `POST /api/auth/login-code` (passwordless 6-digit code sign-in) and `POST /api/auth/reset-password` (updates password hash, revokes all prior sessions via `sessions.deleteByUserId`, and establishes a fresh session).
  - Kept Password and Email Code sign-in inline inside `LoginForm`, extracted Forgot Password into a dedicated `ResetPasswordForm` (`AuthModalMode.RESET_PASSWORD`), shared `SendVerificationCodeRow` across `RegisterForm`, `LoginForm`, and `ResetPasswordForm`, and added schema tests in `authSchemas.test.ts`.

## FEAT-013: Account Deletion via Anonymized Ghost User
- **Severity**: Enhancement
- **Area**: Auth / DB (`server/db/migrations/0007_user_deleted_at.sql`, `server/db/schema.ts`, `server/db/repositories/usersRepo.ts`, `server/db/repositories/sessionsRepo.ts`, `server/db/repositories/activitiesReadRepo.ts`, `server/routes/authRoutes.ts`, `src/schemas/auth.ts`, `src/types/user.ts`, `src/domains/auth/services/authApi.ts`, `src/domains/auth/store/useAuth.ts`, `src/domains/auth/ui/UserProfileView.tsx`, `server/db/persistenceStore.test.ts`)
- **Resolution**:
  - Added nullable `deleted_at` column via migration `0007_user_deleted_at` and filtered `isNull(usersTable.deletedAt)` across user, session, notification, and canonical city queries so ghost users can never sign in, trigger name conflicts, or supply canonical city centers.
  - Implemented `UsersRepository.deleteAsGhost(userId, activeDate)` inside a single transaction to revoke all sessions, clear `user_slots`, remove active tonight `+1`s while decrementing `plusOnesCount`, anonymize authored activities to `'Former Night Owl'` (`AvatarColor.ZINC`), and scrub all user PII (tombstoning `email` to `deleted-<id>@deleted.invalid` so the real email is freed for future sign-ups).
  - Added `POST /api/auth/delete-account` (rate-limited via `authCredentialsRateLimiter` and requiring server-verified `confirmEmail`), removed the 6-digit code from email subjects, added dedicated `DeleteAccountForm` (`AuthModalMode.DELETE_ACCOUNT`) with full explanation and email confirmation, simplified `UserProfileView`, and added unit test coverage in `persistenceStore.test.ts`.

## FEAT-014: Harden 6-Digit Email Verification Code Limits & Memory Pruning
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/utils/verificationCodeStore.ts`, `server/utils/verificationCodeStore.test.ts`, `server/routes/authRoutes.ts`, `server/db.ts`)
- **Resolution**:
  - Extracted ephemeral OTP storage and rate-limiting into `server/utils/verificationCodeStore.ts` (replacing the unbounded `verificationCodes` map in `server/db.ts`).
  - Tightened per-code lockout to **3 attempts**, switched code verification to constant-time `crypto.timingSafeEqual`, aligned server send cooldown to **60 seconds** (matching the client timer), enforced a **5 sends / hour per `(purpose, email)`** sliding-window cap regardless of IP, and added expired-entry pruning + `10,000`-entry eviction cap.
  - Added unit tests in `server/utils/verificationCodeStore.test.ts` covering lockout, expiration, re-issue overwrite, cooldown, hourly cap, pruning, cap eviction, and email cleanup.

## FEAT-015: Revoke Existing Sessions on Password Reset
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/routes/authRoutes.ts`, `server/db/repositories/sessionsRepo.ts`)
- **Resolution**:
  - Verified `POST /api/auth/reset-password` already revokes all existing user sessions via `sessions.deleteByUserId(user.id)` before issuing the fresh session token (introduced alongside `FEAT-011`).

## FEAT-016: Migrate Session Auth from `localStorage` to `HttpOnly` Cookies
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/auth.ts`, `server/routes/authRoutes.ts`, `server/middleware/securityMiddleware.ts`, `src/services/apiClient.ts`, `src/domains/auth/store/useAuth.ts`, `src/types/storage.ts`, `src/schemas/auth.ts`)
- **Resolution**:
  - Restricted `extractSessionToken` in `server/auth.ts` strictly to the `HttpOnly` `tonight_session` cookie (removing `Authorization: Bearer`), stopped returning `token` in auth JSON responses, and updated `GET /api/auth/me` to `ContractAuthLevel.OPTIONAL` (returning `200 { user }` or `200 {}` cleanly for guests while clearing stale session cookies).
  - Hardened `strictCorsMiddleware` in `server/middleware/securityMiddleware.ts` to reject disallowed `Origin` headers with `403` on state-changing `/api/*` requests (`POST`, `PUT`, `PATCH`, `DELETE`) and removed `Authorization` from `Access-Control-Allow-Headers`.
  - Removed `StorageKey.AUTH_TOKEN`, `getStoredToken`, `Authorization: Bearer` header injection, and client `token` state across `apiClient.ts`, `useAuth.ts`, `authApi.ts`, and domain callers; added `credentials: 'same-origin'` on `fetch` and updated `server/auth.test.ts` and `server/middleware/securityMiddleware.test.ts`.

## FEAT-012: Solo-Only Plan Editing & Editability Notice
- **Severity**: Enhancement
- **Area**: Activities (`src/types/activity.ts`, `src/schemas/activities.ts`, `server/db/storeTypes.ts`, `server/db/repositories/activitiesWriteRepo.ts`, `server/db/repositories/activitiesRepo.ts`, `server/routes/activityRoutes.ts`, `src/domains/activities/services/activitiesApi.ts`, `src/domains/activities/store/useTonightItinerary.ts`, `src/domains/activities/utils/activityCacheMutations.ts`, `src/domains/activities/utils/activityFeedback.ts`, `src/domains/activities/utils/activityForm.ts`, `src/domains/activities/ui/useActivityActions.ts`, `src/domains/activities/ui/AddActivityModal.tsx`, `src/domains/activities/ui/TonightSlotCard.tsx`, `src/domains/activities/ui/TonightItineraryHero.tsx`, `server/db/persistenceStore.test.ts`)
- **Resolution**:
  - Added `PUT /api/activities/:id` (`activitiesContracts.updateActivity`) and transactional `ActivitiesWriteRepository.updateActivity` enforcing author-only, non-expired (`userDate`-aware), locked-scope, same-city, and atomic solo-only (`plusOnesCount <= 1`) editing, returning `409 EDIT_LOCKED` if another person joined and clearing removed optional fields.
  - Wired `activitiesApi.updateActivity`, `useTonightItinerary.updateActivity`, full-replacement `syncUpdatedActivityToCaches` (across feed, map pins, detail, and itinerary), and `useActivityActions.runUpdateActivity`.
  - Extended `AddActivityModal` with edit mode (`payload.editActivity`, scope selector locked) and a compact editability `Notice`; added itinerary-only `Pencil` edit triggers with `Tooltip` in `FilledSlotCard` that disable with explanatory tooltips once `plusOnesCount > 1` or when the user has switched to another city.
  - Added unit tests in `server/db/persistenceStore.test.ts` covering solo edit, scope lock, cross-city guard, joiner lock, and non-author rejection.
