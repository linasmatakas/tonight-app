import { api } from '../apiClient';
import {
  User,
  NotificationPreferences,
  NotificationFrequency,
  NotificationPermissionState,
  WebPushSubscription,
  VerificationPurpose,
} from '../../types';

export const authApi = {
  getCurrentUser: () => api.get<{ user: User }>('/api/auth/me'),

  loginAsGuest: () => api.post<{ user: User; token: string }>('/api/auth/guest'),

  loginWithEmail: (email: string, password?: string) =>
    api.post<{ user: User; token: string }>('/api/auth/login', { email, password }),

  registerWithEmail: (data: {
    email: string;
    password: string;
    verificationCode: string;
    displayName?: string;
    alias?: string;
    useAlias?: boolean;
  }) => api.post<{ user: User; token: string }>('/api/auth/register', data),

  sendVerificationCode: (email: string, purpose?: VerificationPurpose) =>
    api.post<{
      success: boolean;
      code?: string;
      message?: string;
      emailSent?: boolean;
      deliveryWarning?: string;
      error?: string;
      retryAfter?: number;
    }>('/api/auth/send-verification', { email, purpose }),

  verifyEmailCode: (email: string, code: string) =>
    api.post<{ success: boolean; error?: string }>('/api/auth/verify-code', { email, code }),

  updateProfile: (data: {
    displayName?: string;
    anonymousAlias?: string;
    useAlias?: boolean;
    avatarColor?: string;
    city?: string;
  }) => api.put<{ success: boolean; user: User }>('/api/auth/profile', data),

  updateNotifications: (data: {
    enabled?: boolean;
    time?: string;
    frequency?: NotificationFrequency;
    browserPermission?: NotificationPermissionState;
    timezone?: string;
    pushSubscription?: WebPushSubscription;
  }) =>
    api.put<{
      success: boolean;
      user: User;
      notificationsEnabled: boolean;
      notificationSettings?: NotificationPreferences;
    }>('/api/auth/notifications', data),

  regenerateAlias: () => api.post<{ success: boolean; alias: string }>('/api/auth/regenerate-alias'),

  logout: () => api.post<{ success: boolean }>('/api/auth/logout'),
};
