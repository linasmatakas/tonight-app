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

## FEAT-012: Solo-Only Plan Editing & Editability Notice
- **Severity**: Enhancement
- **Area**: Activities (`server/routes/activityRoutes.ts`, `server/db/repositories/activitiesWriteRepo.ts`, `src/domains/activities/ui/AddActivityModal.tsx`, `src/domains/activities/ui/TonightSlotCard.tsx`, `src/domains/activities/ui/ActivityCard.tsx`)
- **Behavior**:
  - Authors cannot edit an existing plan's title, category, time slot, vibe, or venue/pin without deleting and recreating it.
- **Expected**:
  - Allow authors to edit their own plan **only while it has no other joiners** (`plusOnesCount <= 1` on both client and server), preventing bait-and-switch edits after others `+1`.
  - Include a lightweight preview/warning notice during creation/editing clarifying that details lock once another person joins, and disable editing with an explanatory tooltip once `plusOnesCount > 1`.

## FEAT-014: Harden 6-Digit Email Verification Code Limits & Memory Pruning
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/routes/authRoutes.ts`, `src/domains/auth/ui/useEmailVerificationCode.ts`)
- **Behavior**:
  - Verification codes currently allow 5 wrong attempts per code and a 30-second per-email cooldown with no hourly per-email send cap, allowing up to 120 emails/hour from distributed IPs and unbounded growth of in-memory code/cooldown maps.
- **Expected**:
  - Tighten per-code lockout from 5 attempts to **3 attempts** and compare codes using `timingSafeEqual`.
  - Align server send cooldown to **60 seconds** (matching the client timer in `useEmailVerificationCode.ts`) and enforce a **5 sends / hour per `(purpose, email)`** sliding-window cap regardless of IP.
  - Prune expired entries and cap map size on `verificationCodes` and `verificationSendCooldowns` to prevent memory leaks from random-email spraying.

## FEAT-015: Revoke Existing Sessions on Password Reset
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/routes/authRoutes.ts`, `server/db/repositories/sessionsRepo.ts`)
- **Behavior**:
  - Completing `POST /api/auth/reset-password` updates the user's password hash and issues a new session token, but leaves previously issued sessions active.
- **Expected**:
  - Revoke all existing sessions for the user (`DELETE FROM sessions WHERE user_id = ?`) inside the password-reset flow before creating the new session, so any stolen or forgotten session is immediately invalidated.

## FEAT-016: Migrate Session Auth from `localStorage` to `HttpOnly` Cookies
- **Severity**: Enhancement / Security
- **Area**: Auth (`server/auth.ts`, `server/routes/authRoutes.ts`, `server/middleware/securityMiddleware.ts`, `src/services/apiClient.ts`, `src/domains/auth/store/useAuth.ts`)
- **Behavior**:
  - Session bearer tokens are persisted in `localStorage` (`StorageKey.AUTH_TOKEN`) and sent via the `Authorization: Bearer` header, making them readable by JavaScript if an XSS vulnerability ever occurs.
- **Expected**:
  - Issue session tokens via `Set-Cookie` with `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` (in production) flags, clear the cookie on logout/account deletion, and read the session cookie server-side in `server/auth.ts` with `credentials: 'same-origin'` on client fetches.
- **Notes**:
  - Verify CSRF posture (with `SameSite=Lax` + JSON `Content-Type` / `Origin` check on state-changing routes) and remove `StorageKey.AUTH_TOKEN` once migrated.

