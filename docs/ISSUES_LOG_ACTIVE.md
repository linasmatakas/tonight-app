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

## FEAT-011: Password Reset & Passwordless Email-Code Login
- **Severity**: Enhancement
- **Area**: Auth (`server/routes/authRoutes.ts`, `src/schemas/auth.ts`, `src/domains/auth/ui/LoginForm.tsx`, `src/domains/auth/ui/AuthModal.tsx`)
- **Behavior**:
  - Users can only sign in with email + password and have no way to recover a forgotten password or sign in via a one-time email code.
- **Expected**:
  - Extend `VerificationPurpose` (`LOGIN_CODE`, `RESET_PASSWORD`) and reuse `sendVerificationCode` + Resend delivery and rate limiting.
  - Support passwordless 6-digit email-code sign-in directly from `LoginForm`.
  - Support forgot-password verification via 6-digit email code to set a new password and revoke existing sessions.

## FEAT-012: Solo-Only Plan Editing & Editability Notice
- **Severity**: Enhancement
- **Area**: Activities (`server/routes/activityRoutes.ts`, `server/db/repositories/activitiesWriteRepo.ts`, `src/domains/activities/ui/AddActivityModal.tsx`, `src/domains/activities/ui/TonightSlotCard.tsx`, `src/domains/activities/ui/ActivityCard.tsx`)
- **Behavior**:
  - Authors cannot edit an existing plan's title, category, time slot, vibe, or venue/pin without deleting and recreating it.
- **Expected**:
  - Allow authors to edit their own plan **only while it has no other joiners** (`plusOnesCount <= 1` on both client and server), preventing bait-and-switch edits after others `+1`.
  - Include a lightweight preview/warning notice during creation/editing clarifying that details lock once another person joins, and disable editing with an explanatory tooltip once `plusOnesCount > 1`.

## FEAT-013: Account Deletion via Anonymized Ghost User
- **Severity**: Enhancement
- **Area**: Auth / DB (`server/db/schema.ts`, `server/db/repositories/usersRepo.ts`, `server/routes/authRoutes.ts`, `src/domains/auth/ui/UserProfileView.tsx`)
- **Behavior**:
  - Members have no self-service way to delete their account and scrub personal data.
- **Expected**:
  - Provide a confirmed "Delete Account" action in `UserProfileView` that converts the user record into an anonymized ghost/tombstone user inside a single DB transaction:
    - Scrub all PII: replace `email` with a unique non-loginable tombstone (freeing the real email for future sign-ups), clear `displayName`, `passwordHash`, and push subscription, disable notifications, set `anonymousAlias = 'Former Night Owl'`, and mark the account deleted so login/sessions are blocked.
    - Hard-delete all `sessions`, `verification_codes`, and `user_slots`; remove the user's `+1` from active tonight plans (decrementing `plusOnesCount`) while preserving existing/shared plans and foreign-key integrity intact (updating `usedAlias = true` / anonymized author attribution where needed).

