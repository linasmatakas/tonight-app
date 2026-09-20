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
  sendVerificationCodeResponseSchema,
  verifyEmailCodeResponseSchema,
  updateProfileResponseSchema,
  updateNotificationsResponseSchema,
  regenerateAliasResponseSchema,
} from '../../schemas/validation';

export const authApi = {
  getCurrentUser: (cancelGroup?: string) =>
    api.get<AuthUserResponse>('/api/auth/me', {
      cancelGroup,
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
    api.post<SendVerificationCodeResponse>('/api/auth/send-verification', { email, purpose }, {
      schema: sendVerificationCodeResponseSchema,
    }),

  verifyEmailCode: (email: string, code: string) =>
    api.post<VerifyEmailCodeResponse>('/api/auth/verify-code', { email, code }, {
      schema: verifyEmailCodeResponseSchema,
    }),

  updateProfile: (data: UpdateProfilePayload) =>
    api.put<UpdateProfileResponse>('/api/auth/profile', data, {
      schema: updateProfileResponseSchema,
    }),

  updateNotifications: (data: UpdateNotificationsPayload) =>
    api.put<UpdateNotificationsResponse>('/api/auth/notifications', data, {
      schema: updateNotificationsResponseSchema,
    }),

  regenerateAlias: () =>
    api.post<RegenerateAliasResponse>('/api/auth/regenerate-alias', undefined, {
      schema: regenerateAliasResponseSchema,
    }),

  logout: () => api.post<LogoutResponse>('/api/auth/logout'),
};
