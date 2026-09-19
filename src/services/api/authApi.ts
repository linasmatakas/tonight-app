import { api } from '../apiClient';
import {
  VerificationPurpose,
  AuthUserResponse,
  LoginResponse,
  RegisterRequestPayload,
  SendVerificationCodeResponse,
  VerifyEmailCodeResponse,
  UpdateProfilePayload,
  UpdateProfileResponse,
  UpdateNotificationsPayload,
  UpdateNotificationsResponse,
  RegenerateAliasResponse,
  LogoutResponse,
} from '../../types';

export const authApi = {
  getCurrentUser: () => api.get<AuthUserResponse>('/api/auth/me'),

  loginWithEmail: (email: string, password?: string) =>
    api.post<LoginResponse>('/api/auth/login', { email, password }),

  registerWithEmail: (data: RegisterRequestPayload) =>
    api.post<LoginResponse>('/api/auth/register', data),

  sendVerificationCode: (email: string, purpose?: VerificationPurpose) =>
    api.post<SendVerificationCodeResponse>('/api/auth/send-verification', { email, purpose }),

  verifyEmailCode: (email: string, code: string) =>
    api.post<VerifyEmailCodeResponse>('/api/auth/verify-code', { email, code }),

  updateProfile: (data: UpdateProfilePayload) =>
    api.put<UpdateProfileResponse>('/api/auth/profile', data),

  updateNotifications: (data: UpdateNotificationsPayload) =>
    api.put<UpdateNotificationsResponse>('/api/auth/notifications', data),

  regenerateAlias: () => api.post<RegenerateAliasResponse>('/api/auth/regenerate-alias'),

  logout: () => api.post<LogoutResponse>('/api/auth/logout'),
};
