import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  User,
  NotificationFrequency,
  NotificationPermissionState,
  WebPushSubscription,
  VerificationPurpose,
  VerificationPurposeEnum,
} from '../types';
import { authApi } from '../services/api';
import { resolveAuthError, AuthFormField } from '../utils/authErrors';
import { storageService, StorageKey } from '../services/storageService';
import { AuthContext, AuthActionResult } from './authContextDef';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>();
  const [token, setToken] = useState<string>(() => storageService.getItem(StorageKey.AUTH_TOKEN) || '');
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize auth
  useEffect(() => {
    async function initAuth() {
      const storedToken = storageService.getItem(StorageKey.AUTH_TOKEN);
      if (storedToken) {
        const res = await authApi.getCurrentUser();
        if (res.ok && res.data) {
          setUser(res.data.user);
          setToken(storedToken);
          setLoading(false);
          return;
        }
      }

      // No token or invalid -> automatically initialize seamless guest session
      const guestRes = await authApi.loginAsGuest();
      if (guestRes.ok && guestRes.data) {
        setUser(guestRes.data.user);
        setToken(guestRes.data.token);
        storageService.setItem(StorageKey.AUTH_TOKEN, guestRes.data.token);
      }
      setLoading(false);
    }

    void initAuth();
  }, []);

  const loginAsGuest = useCallback(async () => {
    setLoading(true);
    const res = await authApi.loginAsGuest();
    if (res.ok && res.data) {
      setUser(res.data.user);
      setToken(res.data.token);
      storageService.setItem(StorageKey.AUTH_TOKEN, res.data.token);
    }
    setLoading(false);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password?: string): Promise<AuthActionResult> => {
    setLoading(true);
    const { data, error } = await authApi.loginWithEmail(email, password);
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
    purpose: VerificationPurpose = VerificationPurposeEnum.REGISTER
  ): Promise<{
    success: boolean;
    code?: string;
    message?: string;
    emailSent?: boolean;
    deliveryWarning?: string;
    error?: string;
    retryAfter?: number;
  }> => {
    const { data, error } = await authApi.sendVerificationCode(email, purpose);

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
    const { error } = await authApi.verifyEmailCode(email, code);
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
    const { data, error } = await authApi.registerWithEmail({
      email,
      password,
      verificationCode,
      displayName,
      alias,
      useAlias,
    });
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

    const { data: resData, error } = await authApi.updateProfile(data);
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

  const updateNotifications = useCallback(
    async (prefs: {
      enabled?: boolean;
      time?: string;
      frequency?: NotificationFrequency;
      browserPermission?: NotificationPermissionState;
      timezone?: string;
      pushSubscription?: WebPushSubscription;
    }): Promise<{ success: boolean; error?: string }> => {
      if (!token || !user) {
        return { success: false, error: 'Authentication required' };
      }
      if (user.isGuest) {
        return { success: false, error: 'Guests cannot configure push notifications. Please sign in or register.' };
      }
      const res = await authApi.updateNotifications(prefs);
      if (res.ok && res.data) {
        setUser(res.data.user);
        return { success: true };
      }
      return { success: false, error: res.ok ? undefined : res.error.message };
    },
    [token, user]
  );

  const regenerateAlias = useCallback(async (): Promise<string | undefined> => {
    if (!user || !token) {return undefined;}
    const res = await authApi.regenerateAlias();
    if (res.ok && res.data && res.data.success) {
      setUser((prev) => (prev ? { ...prev, anonymousAlias: res.data.alias } : undefined));
      return res.data.alias;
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

