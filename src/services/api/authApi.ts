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
  AuthErrorPayload,
} from '#shared/types';
import {
  authUserResponseSchema,
  loginResponseSchema,
  sendVerificationCodeResponseSchema,
  verifyEmailCodeResponseSchema,
  updateProfileResponseSchema,
  updateNotificationsResponseSchema,
  regenerateAliasResponseSchema,
  logoutResponseSchema,
} from '#shared/schemas/validation';

export const authApi = {
  getCurrentUser: (cancelGroup?: string) =>
    api.get<AuthUserResponse, AuthErrorPayload>('/api/auth/me', {
      cancelGroup,
      schema: authUserResponseSchema,
    }),

  loginWithEmail: (email: string, password?: string) =>
    api.post<LoginResponse, AuthErrorPayload>('/api/auth/login', { email, password }, {
      schema: loginResponseSchema,
    }),

  registerWithEmail: (data: RegisterRequestPayload) =>
    api.post<LoginResponse, AuthErrorPayload>('/api/auth/register', data, {
      schema: loginResponseSchema,
    }),

  sendVerificationCode: (email: string, purpose?: VerificationPurpose) =>
    api.post<SendVerificationCodeResponse, AuthErrorPayload>('/api/auth/send-verification', { email, purpose }, {
      schema: sendVerificationCodeResponseSchema,
    }),

  verifyEmailCode: (email: string, code: string) =>
    api.post<VerifyEmailCodeResponse, AuthErrorPayload>('/api/auth/verify-code', { email, code }, {
      schema: verifyEmailCodeResponseSchema,
    }),

  updateProfile: (data: UpdateProfilePayload) =>
    api.put<UpdateProfileResponse, AuthErrorPayload>('/api/auth/profile', data, {
      schema: updateProfileResponseSchema,
    }),

  updateNotifications: (data: UpdateNotificationsPayload) =>
    api.put<UpdateNotificationsResponse, AuthErrorPayload>('/api/auth/notifications', data, {
      schema: updateNotificationsResponseSchema,
    }),

  regenerateAlias: () =>
    api.post<RegenerateAliasResponse, AuthErrorPayload>('/api/auth/regenerate-alias', undefined, {
      schema: regenerateAliasResponseSchema,
    }),

  logout: () =>
    api.post<LogoutResponse, AuthErrorPayload>('/api/auth/logout', undefined, {
      schema: logoutResponseSchema,
    }),
};
