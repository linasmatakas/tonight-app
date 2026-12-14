import { create } from 'zustand';
import {
  User,
  AuthFormField,
  StorageKey,
  RegisterRequestPayload,
  UpdateProfilePayload,
  type LoginResponse,
  type AuthErrorPayload,
  type ApiErrorShape,
} from '#shared/types';
import { err, ok, type Result } from '#shared/utils/result';
import { authApi } from '../services/authApi';
import { resolveAuthError } from '../utils/authErrors';
import { getStorageItem, setStorageItem, removeStorageItem } from '#shared/services/storageService';

const AUTH_ME_CANCEL_GROUP = 'auth:me';

export type AuthActionResult =
  | { ok: true; user: User; error?: undefined; field?: undefined }
  | { ok: false; user?: undefined; error: string; field: AuthFormField };

export type RegenerateAliasResult =
  { ok: true; alias: string; error?: undefined } | { ok: false; alias?: undefined; error: string };

export interface AuthStoreState {
  user?: User;
  token?: string;
  /** True only while validating a persisted session token on initial app boot. */
  loading: boolean;
  hydrateSession: () => Promise<Result<void, string>>;
  loginWithEmail: (email: string, password?: string) => Promise<AuthActionResult>;
  loginWithCode: (email: string, verificationCode: string) => Promise<AuthActionResult>;
  resetPassword: (email: string, verificationCode: string, newPassword: string) => Promise<AuthActionResult>;
  registerWithEmail: (data: RegisterRequestPayload) => Promise<AuthActionResult>;
  updateProfile: (data: UpdateProfilePayload) => Promise<AuthActionResult>;
  syncUser: (user: User) => void;
  logout: () => void;
  deleteAccount: (confirmEmail: string) => Promise<Result<void, string>>;
  regenerateAlias: () => Promise<RegenerateAliasResult>;
}

let initPromise: Promise<Result<void, string>> | undefined;
let sessionRevision = 0;

function getAuthIdentitySignature(user?: User): string {
  return user
    ? `${user.id}:${user.displayName ?? ''}:${user.anonymousAlias}:${user.useAlias}:${user.avatarColor}`
    : 'guest';
}

const initialToken = getStorageItem(StorageKey.AUTH_TOKEN) || undefined;

/**
 * Global Zustand store owning the authenticated user session.
 * Call `useAuth.getState().hydrateSession()` once at app boot (`AppWorkspace`)
 * so stories and unit tests never trigger unexpected `/api/auth/me` requests on import.
 */
export const useAuth = create<AuthStoreState>((set, get) => {
  const commitAuthResponse = (
    res: Result<LoginResponse, ApiErrorShape<AuthErrorPayload>>,
    fallbackMessage: string,
  ): AuthActionResult => {
    if (!res.ok) {
      const resolved = resolveAuthError(res.error, fallbackMessage);
      return { ok: false, error: resolved.message, field: resolved.field };
    }

    sessionRevision += 1;
    initPromise = Promise.resolve(ok(undefined));
    setStorageItem(StorageKey.AUTH_TOKEN, res.data.token);
    set({ user: res.data.user, token: res.data.token, loading: false });
    return { ok: true, user: res.data.user };
  };

  return {
    user: undefined,
    token: initialToken,
    loading: Boolean(initialToken),

    hydrateSession: (): Promise<Result<void, string>> => {
      if (initPromise) {
        return initPromise;
      }

      const storedToken = getStorageItem(StorageKey.AUTH_TOKEN);
      if (!storedToken) {
        if (get().loading) {
          set({ loading: false });
        }
        initPromise = Promise.resolve(ok(undefined));
        return initPromise;
      }

      if (!get().loading) {
        set({ loading: true });
      }

      const startRevision = sessionRevision;
      initPromise = (async (): Promise<Result<void, string>> => {
        const res = await authApi.getCurrentUser(AUTH_ME_CANCEL_GROUP);
        if (sessionRevision !== startRevision) {
          return ok(undefined);
        }

        if (res.ok) {
          set({
            user: res.data.user,
            token: storedToken,
            loading: false,
          });
          return ok(undefined);
        }

        if (res.error.isAborted) {
          initPromise = undefined;
          set({ loading: false });
          return ok(undefined);
        }

        const isRejectedToken = res.error.status === 401 || res.error.status === 403;
        if (isRejectedToken) {
          removeStorageItem(StorageKey.AUTH_TOKEN);
          set({
            user: undefined,
            token: undefined,
            loading: false,
          });
          return ok(undefined);
        }

        // Transient network or 5xx error: keep stored token intact so a brief outage does not log the user out
        initPromise = undefined;
        set({
          user: undefined,
          loading: false,
        });
        return err(res.error.message || 'Could not restore your session.');
      })();

      return initPromise;
    },

    loginWithEmail: async (email: string, password?: string): Promise<AuthActionResult> =>
      commitAuthResponse(await authApi.loginWithEmail(email, password), 'Failed to sign in'),

    loginWithCode: async (email: string, verificationCode: string): Promise<AuthActionResult> =>
      commitAuthResponse(await authApi.loginWithCode(email, verificationCode), 'Failed to sign in with code'),

    resetPassword: async (email: string, verificationCode: string, newPassword: string): Promise<AuthActionResult> =>
      commitAuthResponse(await authApi.resetPassword(email, verificationCode, newPassword), 'Failed to reset password'),

    registerWithEmail: async (payload: RegisterRequestPayload): Promise<AuthActionResult> =>
      commitAuthResponse(
        await authApi.registerWithEmail({
          ...payload,
          useAlias: payload.useAlias ?? true,
        }),
        'Failed to register',
      ),

    updateProfile: async (data: UpdateProfilePayload): Promise<AuthActionResult> => {
      const { token, user } = get();
      if (!token || !user) {
        return {
          ok: false,
          error: 'Not authenticated',
          field: AuthFormField.GENERAL,
        };
      }

      const res = await authApi.updateProfile(data);
      if (!res.ok) {
        const resolved = resolveAuthError(res.error, 'Network error updating profile');
        return { ok: false, error: resolved.message, field: resolved.field };
      }

      set({ user: res.data.user });
      return { ok: true, user: res.data.user };
    },

    syncUser: (user: User) => {
      set((state) => (state.token ? { user } : state));
    },

    logout: () => {
      const prevToken = get().token;
      sessionRevision += 1;
      initPromise = Promise.resolve(ok(undefined));
      removeStorageItem(StorageKey.AUTH_TOKEN);
      set({ token: undefined, user: undefined, loading: false });
      if (prevToken) {
        void authApi.logout(prevToken);
      }
    },

    deleteAccount: async (confirmEmail: string): Promise<Result<void, string>> => {
      const { token, user } = get();
      if (!user || !token) {
        return err('Authentication required');
      }
      const res = await authApi.deleteAccount(confirmEmail);
      if (!res.ok) {
        return err(res.error.message || 'Could not delete account');
      }
      sessionRevision += 1;
      initPromise = Promise.resolve(ok(undefined));
      removeStorageItem(StorageKey.AUTH_TOKEN);
      set({ token: undefined, user: undefined, loading: false });
      return ok(undefined);
    },

    regenerateAlias: async (): Promise<RegenerateAliasResult> => {
      const { token, user } = get();
      if (!user || !token) {
        return { ok: false, error: 'Authentication required' };
      }
      const res = await authApi.regenerateAlias();
      if (!res.ok) {
        return { ok: false, error: res.error.message };
      }
      const nextAlias = res.data.alias;
      set((state) => ({
        user: state.user ? { ...state.user, anonymousAlias: nextAlias } : undefined,
      }));
      return { ok: true, alias: nextAlias };
    },
  };
});

interface AuthIdentityChange {
  /** True when the active account changed (login, logout, account switch); false for in-place profile/alias updates. */
  accountChanged: boolean;
  /** True when initial persisted session hydration settles on app boot. */
  isInitialBoot: boolean;
}

/**
 * Subscribes to settled auth identity changes (initial boot, login, logout, display/alias updates)
 * so app-level stores and caches can react synchronously without extra render frames.
 */
export function subscribeAuthIdentity(listener: (change: AuthIdentityChange) => void): () => void {
  const initialState = useAuth.getState();
  let lastSettledSignature = initialState.loading ? undefined : getAuthIdentitySignature(initialState.user);
  let lastSettledUserId = initialState.loading ? undefined : initialState.user?.id;

  return useAuth.subscribe((state) => {
    if (state.loading) {
      return;
    }
    const nextSignature = getAuthIdentitySignature(state.user);
    const nextUserId = state.user?.id;
    if (lastSettledSignature === undefined) {
      lastSettledSignature = nextSignature;
      lastSettledUserId = nextUserId;
      listener({ accountChanged: true, isInitialBoot: true });
      return;
    }
    if (lastSettledSignature !== nextSignature) {
      const accountChanged = lastSettledUserId !== nextUserId;
      lastSettledSignature = nextSignature;
      lastSettledUserId = nextUserId;
      listener({ accountChanged, isInitialBoot: false });
    }
  });
}
