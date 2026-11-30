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
