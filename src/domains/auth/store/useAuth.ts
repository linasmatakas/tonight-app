import { useEffect } from 'react';
import { create } from 'zustand';
import {
  User,
  VerificationPurpose,
  AuthFormField,
  StorageKey,
  RegisterRequestPayload,
  UpdateProfilePayload,
} from '#shared/types';
import { authApi } from '../services/authApi';
import { resolveAuthError } from '../utils/authErrors';
import { getStorageItem, setStorageItem, removeStorageItem } from '#shared/services/storageService';

const AUTH_ME_CANCEL_GROUP = 'auth:me';

export type AuthActionResult =
  | { ok: true; user: User; error?: undefined; field?: undefined }
  | { ok: false; user?: undefined; error: string; field: AuthFormField };

export type SendVerificationCodeResult =
  | {
      ok: true;
      code?: string;
      emailSent?: boolean;
      deliveryWarning?: string;
      error?: undefined;
      retryAfter?: undefined;
    }
  | {
      ok: false;
      code?: undefined;
      emailSent?: undefined;
      deliveryWarning?: undefined;
      error: string;
      retryAfter?: number;
    };

export type RegenerateAliasResult =
  { ok: true; alias: string; error?: undefined } | { ok: false; alias?: undefined; error: string };

export interface AuthStoreState {
  user?: User;
  token?: string;
  loading: boolean;
  loginWithEmail: (email: string, password?: string) => Promise<AuthActionResult>;
  sendVerificationCode: (email: string, purpose?: VerificationPurpose) => Promise<SendVerificationCodeResult>;
  registerWithEmail: (data: RegisterRequestPayload) => Promise<AuthActionResult>;
  updateProfile: (data: UpdateProfilePayload) => Promise<AuthActionResult>;
  syncUser: (user: User) => void;
  logout: () => void;
  regenerateAlias: () => Promise<RegenerateAliasResult>;
}

let initPromise: Promise<void> | undefined;
let sessionRevision = 0;

function getAuthIdentitySignature(user?: User): string {
  return user
    ? `${user.id}:${user.displayName ?? ''}:${user.anonymousAlias}:${user.useAlias}:${user.avatarColor}`
    : 'guest';
}

const useAuthStore = create<AuthStoreState>((set, get) => ({
  user: undefined,
  token: getStorageItem(StorageKey.AUTH_TOKEN) || undefined,
  loading: true,

  loginWithEmail: async (email: string, password?: string): Promise<AuthActionResult> => {
    set({ loading: true });
    const res = await authApi.loginWithEmail(email, password);

    if (!res.ok) {
      set({ loading: false });
      const resolved = resolveAuthError(res.error, 'Failed to sign in');
      return { ok: false, error: resolved.message, field: resolved.field };
    }

    sessionRevision += 1;
    initPromise = Promise.resolve();
    setStorageItem(StorageKey.AUTH_TOKEN, res.data.token);
    set({ user: res.data.user, token: res.data.token, loading: false });
    return { ok: true, user: res.data.user };
  },

  sendVerificationCode: async (
    email: string,
    purpose: VerificationPurpose = VerificationPurpose.REGISTER,
  ): Promise<SendVerificationCodeResult> => {
    const res = await authApi.sendVerificationCode(email, purpose);

    if (!res.ok) {
      const resolved = resolveAuthError(res.error, 'Network error sending verification code');
      return {
        ok: false,
        error: resolved.message,
        retryAfter: res.error.data?.retryAfter,
      };
    }

    return {
      ok: true,
      code: res.data.code,
      emailSent: res.data.emailSent,
      deliveryWarning: res.data.deliveryWarning,
    };
  },

  registerWithEmail: async (payload: RegisterRequestPayload): Promise<AuthActionResult> => {
    set({ loading: true });
    const res = await authApi.registerWithEmail({
      ...payload,
      useAlias: payload.useAlias ?? true,
    });

    if (!res.ok) {
      set({ loading: false });
      const resolved = resolveAuthError(res.error, 'Failed to register');
      return { ok: false, error: resolved.message, field: resolved.field };
    }

    sessionRevision += 1;
    initPromise = Promise.resolve();
    setStorageItem(StorageKey.AUTH_TOKEN, res.data.token);
    set({ user: res.data.user, token: res.data.token, loading: false });
    return { ok: true, user: res.data.user };
  },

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
    initPromise = Promise.resolve();
    removeStorageItem(StorageKey.AUTH_TOKEN);
    set({ token: undefined, user: undefined, loading: false });
    if (prevToken) {
      authApi.logout().catch(() => {});
    }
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
}));

function ensureAuthInitialized(): Promise<void> {
  if (initPromise) {
    return initPromise;
  }

  const startRevision = sessionRevision;
  initPromise = (async () => {
    const storedToken = getStorageItem(StorageKey.AUTH_TOKEN);
    if (storedToken) {
      const res = await authApi.getCurrentUser(AUTH_ME_CANCEL_GROUP);
      if (sessionRevision !== startRevision) {
        return;
      }
      if (res.ok) {
        useAuthStore.setState({
          user: res.data.user,
          token: storedToken,
          loading: false,
        });
        return;
      }
      if (!res.error.isAborted) {
        removeStorageItem(StorageKey.AUTH_TOKEN);
      }
    }

    if (sessionRevision !== startRevision) {
      return;
    }
    useAuthStore.setState({
      user: undefined,
      token: undefined,
      loading: false,
    });
  })();

  return initPromise;
}

interface AuthIdentityChange {
  /** True when the active account changed (login, logout, account switch); false for in-place profile/alias updates. */
  accountChanged: boolean;
}

/**
 * Subscribes to settled auth identity changes (login, logout, display/alias updates)
 * so app-level caches can react once rather than per mounted hook instance.
 */
export function subscribeAuthIdentity(listener: (change: AuthIdentityChange) => void): () => void {
  const initialState = useAuthStore.getState();
  let lastSettledSignature = initialState.loading ? undefined : getAuthIdentitySignature(initialState.user);
  let lastSettledUserId = initialState.loading ? undefined : initialState.user?.id;

  return useAuthStore.subscribe((state) => {
    if (state.loading) {
      return;
    }
    const nextSignature = getAuthIdentitySignature(state.user);
    const nextUserId = state.user?.id;
    if (lastSettledSignature !== undefined && lastSettledSignature !== nextSignature) {
      listener({ accountChanged: lastSettledUserId !== nextUserId });
    }
    lastSettledSignature = nextSignature;
    lastSettledUserId = nextUserId;
  });
}

const identitySelector = (state: AuthStoreState): AuthStoreState => state;

export function useAuth(): AuthStoreState;
export function useAuth<T>(selector: (state: AuthStoreState) => T): T;
export function useAuth<T>(selector?: (state: AuthStoreState) => T) {
  useEffect(() => {
    void ensureAuthInitialized();
  }, []);

  return useAuthStore((selector ?? identitySelector) as (state: AuthStoreState) => T);
}
