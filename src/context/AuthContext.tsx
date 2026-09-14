import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { User, NotificationPreferences } from '../types';
import { authApi } from '../services/api';
import { safeCall } from '../services/apiClient';
import { resolveAuthError, AuthFormField } from '../utils/authErrors';
import { storageService, StorageKey } from '../services/storageService';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  field?: AuthFormField;
  user?: User;
}

interface AuthContextType {
  user?: User;
  token?: string;
  loading: boolean;
  loginAsGuest: () => Promise<void>;
  loginWithEmail: (email: string, password?: string) => Promise<AuthActionResult>;
  sendVerificationCode: (
    email: string,
    purpose?: 'register' | 'verify'
  ) => Promise<{
    success: boolean;
    code?: string;
    message?: string;
    emailSent?: boolean;
    deliveryWarning?: string;
    error?: string;
    retryAfter?: number;
  }>;
  verifyEmailCode: (email: string, code: string) => Promise<{ success: boolean; error?: string; field?: AuthFormField }>;
  registerWithEmail: (email: string, password: string, verificationCode: string, displayName?: string, alias?: string, useAlias?: boolean) => Promise<AuthActionResult>;
  updateProfile: (data: { displayName?: string; anonymousAlias?: string; useAlias?: boolean; avatarColor?: string; city?: string }) => Promise<AuthActionResult>;
  logout: () => void;
  updateNotifications: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  regenerateAlias: () => Promise<string | undefined>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>();
  const [token, setToken] = useState<string>(() => storageService.getItem(StorageKey.AUTH_TOKEN) || '');
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize auth
  useEffect(() => {
    async function initAuth() {
      const storedToken = storageService.getItem(StorageKey.AUTH_TOKEN);
      if (storedToken) {
        const { data, error } = await safeCall(authApi.getCurrentUser());
        if (!error && data) {
          setUser(data.user);
          setToken(storedToken);
          setLoading(false);
          return;
        }
        console.warn('Session check failed, will start guest session:', error?.message);
      }

      // No token or invalid -> automatically initialize seamless guest session
      const { data: guestData, error: guestError } = await safeCall(authApi.loginAsGuest());
      if (guestData) {
        setUser(guestData.user);
        setToken(guestData.token);
        storageService.setItem(StorageKey.AUTH_TOKEN, guestData.token);
      } else {
        console.error('Failed to create guest user:', guestError?.message);
      }
      setLoading(false);
    }

    void initAuth();
  }, []);

  const loginAsGuest = useCallback(async () => {
    setLoading(true);
    const { data } = await safeCall(authApi.loginAsGuest());
    if (data) {
      setUser(data.user);
      setToken(data.token);
      storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    }
    setLoading(false);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password?: string): Promise<AuthActionResult> => {
    setLoading(true);
    const { data, error } = await safeCall(authApi.loginWithEmail(email, password));
    setLoading(false);

    if (error) {
      const resolved = resolveAuthError(error, 'Failed to sign in');
      return { success: false, error: resolved.message, field: resolved.field };
    }

    setUser(data.user);
    setToken(data.token);
    storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    return { success: true, user: data.user };
  }, []);

  const sendVerificationCode = useCallback(async (
    email: string,
    purpose: 'register' | 'verify' = 'register'
  ): Promise<{
    success: boolean;
    code?: string;
    message?: string;
    emailSent?: boolean;
    deliveryWarning?: string;
    error?: string;
    retryAfter?: number;
  }> => {
    const { data, error } = await safeCall(authApi.sendVerificationCode(email, purpose));

    if (error) {
      const resolved = resolveAuthError(error, 'Network error sending verification code');
      const retryAfter = typeof error.data === 'object' && error.data !== null && 'retryAfter' in error.data
        ? (error.data as { retryAfter?: number }).retryAfter
        : undefined;
      return {
        success: false,
        error: resolved.message,
        retryAfter,
      };
    }

    return {
      success: true,
      code: data.code,
      message: data.message,
      emailSent: data.emailSent,
      deliveryWarning: data.deliveryWarning,
    };
  }, []);

  const verifyEmailCode = useCallback(async (
    email: string,
    code: string
  ): Promise<{ success: boolean; error?: string; field?: AuthFormField }> => {
    const { error } = await safeCall(authApi.verifyEmailCode(email, code));
    if (error) {
      const resolved = resolveAuthError(error, 'Network error verifying email');
      return { success: false, error: resolved.message, field: resolved.field };
    }
    return { success: true };
  }, []);

  const registerWithEmail = useCallback(async (
    email: string,
    password = 'password1',
    verificationCode: string,
    displayName?: string,
    alias?: string,
    useAlias = true
  ): Promise<AuthActionResult> => {
    setLoading(true);
    const { data, error } = await safeCall(
      authApi.registerWithEmail({
        email,
        password,
        verificationCode,
        displayName,
        alias,
        useAlias,
      })
    );
    setLoading(false);

    if (error) {
      const resolved = resolveAuthError(error, 'Failed to register');
      return { success: false, error: resolved.message, field: resolved.field };
    }

    setUser(data.user);
    setToken(data.token);
    storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    return { success: true, user: data.user };
  }, []);

  const updateProfile = useCallback(async (data: {
    displayName?: string;
    anonymousAlias?: string;
    useAlias?: boolean;
    avatarColor?: string;
    city?: string;
  }): Promise<AuthActionResult> => {
    if (!token || !user) {
      return { success: false, error: 'Not authenticated', field: 'general' };
    }

    const { data: resData, error } = await safeCall(authApi.updateProfile(data));
    if (error) {
      const resolved = resolveAuthError(error, 'Network error updating profile');
      return { success: false, error: resolved.message, field: resolved.field };
    }

    setUser(resData.user);
    return { success: true, user: resData.user };
  }, [token, user]);

  const logout = useCallback(() => {
    const prevToken = token;
    storageService.removeItem(StorageKey.AUTH_TOKEN);
    setToken(undefined);
    setUser(undefined);
    if (prevToken) {
      authApi.logout().catch(() => {});
    }
    loginAsGuest();
  }, [token, loginAsGuest]);

  const updateNotifications = useCallback(async (prefs: Partial<NotificationPreferences>) => {
    if (!token || !user) {return;}
    const { data, error } = await safeCall(authApi.updateNotifications(prefs));
    if (data) {
      setUser((prev) => (prev ? { ...prev, notificationSettings: data.notificationSettings } : undefined));
    } else if (error) {
      console.error('Failed to update notification preferences:', error.message);
    }
  }, [token, user]);

  const regenerateAlias = useCallback(async (): Promise<string | undefined> => {
    if (!user || !token) {return undefined;}
    const { data, error } = await safeCall(authApi.regenerateAlias());
    if (data && data.success) {
      setUser((prev) => (prev ? { ...prev, anonymousAlias: data.alias } : undefined));
      return data.alias;
    }
    if (error) {
      console.error('Failed to regenerate unique alias:', error.message);
    }
    return undefined;
  }, [user, token]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      loginAsGuest,
      loginWithEmail,
      sendVerificationCode,
      verifyEmailCode,
      registerWithEmail,
      updateProfile,
      logout,
      updateNotifications,
      regenerateAlias,
    }),
    [
      user,
      token,
      loading,
      loginAsGuest,
      loginWithEmail,
      sendVerificationCode,
      verifyEmailCode,
      registerWithEmail,
      updateProfile,
      logout,
      updateNotifications,
      regenerateAlias,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
