import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { User, NotificationPreferences } from '../types';
import { authApi } from '../services/api';
import { ApiError } from '../services/apiClient';
import { storageService, StorageKey } from '../services/storageService';

interface AuthContextType {
  user?: User;
  token?: string;
  loading: boolean;
  loginAsGuest: () => Promise<void>;
  loginWithEmail: (email: string, password?: string) => Promise<void>;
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
  verifyEmailCode: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (email: string, password: string, verificationCode: string, displayName?: string, alias?: string, useAlias?: boolean) => Promise<void>;
  updateProfile: (data: { displayName?: string; anonymousAlias?: string; useAlias?: boolean; avatarColor?: string; city?: string }) => Promise<{ success: boolean; error?: string }>;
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
      if (token) {
        try {
          const data = await authApi.getCurrentUser();
          setUser(data.user);
          setLoading(false);
          return;
        } catch (e) {
          console.warn('Session check failed, will start guest session:', e);
        }
      }

      // No token or invalid -> automatically initialize seamless guest session
      try {
        const data = await authApi.loginAsGuest();
        setUser(data.user);
        setToken(data.token);
        storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
      } catch (err) {
        console.error('Failed to create guest user:', err);
      } finally {
        setLoading(false);
      }
    }

    initAuth();
  }, []);

  const loginAsGuest = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authApi.loginAsGuest();
      setUser(data.user);
      setToken(data.token);
      storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password?: string) => {
    setLoading(true);
    try {
      const data = await authApi.loginWithEmail(email, password);
      setUser(data.user);
      setToken(data.token);
      storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    } catch (err: any) {
      throw new Error(err.message || 'Failed to sign in', { cause: err });
    } finally {
      setLoading(false);
    }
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
    try {
      const data = await authApi.sendVerificationCode(email, purpose);
      return {
        success: true,
        code: data.code,
        message: data.message,
        emailSent: data.emailSent,
        deliveryWarning: data.deliveryWarning,
      };
    } catch (e: any) {
      return {
        success: false,
        error: e.message || 'Network error sending verification code',
        retryAfter: e instanceof ApiError ? e.data?.retryAfter : undefined,
      };
    }
  }, []);

  const verifyEmailCode = useCallback(async (
    email: string,
    code: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      await authApi.verifyEmailCode(email, code);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error verifying email' };
    }
  }, []);

  const registerWithEmail = useCallback(async (
    email: string,
    password = 'password1',
    verificationCode: string,
    displayName?: string,
    alias?: string,
    useAlias = true
  ) => {
    setLoading(true);
    try {
      const data = await authApi.registerWithEmail({
        email,
        password,
        verificationCode,
        displayName,
        alias,
        useAlias,
      });
      setUser(data.user);
      setToken(data.token);
      storageService.setItem(StorageKey.AUTH_TOKEN, data.token);
    } catch (err: any) {
      throw new Error(err.message || 'Failed to register', { cause: err });
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (data: {
    displayName?: string;
    anonymousAlias?: string;
    useAlias?: boolean;
    avatarColor?: string;
    city?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!token || !user) {return { success: false, error: 'Not authenticated' };}
    try {
      const resData = await authApi.updateProfile(data);
      setUser(resData.user);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error updating profile' };
    }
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
    try {
      const data = await authApi.updateNotifications(prefs);
      setUser((prev) => (prev ? { ...prev, notificationSettings: data.notificationSettings } : undefined));
    } catch (e) {
      console.error('Failed to update notification preferences:', e);
    }
  }, [token, user]);

  const regenerateAlias = useCallback(async (): Promise<string | undefined> => {
    if (!user || !token) {return undefined;}
    try {
      const data = await authApi.regenerateAlias();
      if (data.success) {
        setUser((prev) => (prev ? { ...prev, anonymousAlias: data.alias } : undefined));
        return data.alias;
      }
    } catch (e) {
      console.error('Failed to regenerate unique alias:', e);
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
