import { createContext } from 'react';
import {
  User,
  NotificationFrequency,
  NotificationPermissionState,
  WebPushSubscription,
  VerificationPurpose,
} from '../types';
import { AuthFormField } from '../utils/authErrors';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  field?: AuthFormField;
  user?: User;
}

export interface AuthContextType {
  user?: User;
  token?: string;
  loading: boolean;
  loginAsGuest: () => Promise<void>;
  loginWithEmail: (email: string, password?: string) => Promise<AuthActionResult>;
  sendVerificationCode: (
    email: string,
    purpose?: VerificationPurpose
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
  updateNotifications: (data: {
    enabled?: boolean;
    time?: string;
    frequency?: NotificationFrequency;
    browserPermission?: NotificationPermissionState;
    timezone?: string;
    pushSubscription?: WebPushSubscription;
  }) => Promise<{ success: boolean; error?: string }>;
  regenerateAlias: () => Promise<string | undefined>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
