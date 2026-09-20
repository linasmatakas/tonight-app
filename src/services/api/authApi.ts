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
import {
  authUserResponseSchema,
  loginResponseSchema,
} from '../../schemas/validation';

export const authApi = {
  getCurrentUser: (signal?: AbortSignal) =>
    api.get<AuthUserResponse>('/api/auth/me', {
      signal,
      schema: authUserResponseSchema,
    }),

  loginWithEmail: (email: string, password?: string) =>
    api.post<LoginResponse>('/api/auth/login', { email, password }, {
      schema: loginResponseSchema,
    }),

  registerWithEmail: (data: RegisterRequestPayload) =>
    api.post<LoginResponse>('/api/auth/register', data, {
      schema: loginResponseSchema,
    }),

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
