import { api } from '#shared/services/apiClient';
import { authContracts } from '#shared/schemas/auth';
import {
  VerificationPurpose,
  RegisterRequestPayload,
  UpdateProfilePayload,
  UpdateNotificationsPayload,
  AuthErrorPayload,
} from '#shared/types';

export const authApi = {
  getCurrentUser: (cancelGroup?: string) =>
    api.call<typeof authContracts.getCurrentUser, AuthErrorPayload>(
      authContracts.getCurrentUser,
      { cancelGroup }
    ),

  loginWithEmail: (email: string, password?: string) =>
    api.call<typeof authContracts.loginWithEmail, AuthErrorPayload>(
      authContracts.loginWithEmail,
      {
        body: { email, password: password ?? '' },
      }
    ),

  registerWithEmail: (data: RegisterRequestPayload) =>
    api.call<typeof authContracts.registerWithEmail, AuthErrorPayload>(
      authContracts.registerWithEmail,
      { body: data }
    ),

  sendVerificationCode: (email: string, purpose?: VerificationPurpose) =>
    api.call<typeof authContracts.sendVerificationCode, AuthErrorPayload>(
      authContracts.sendVerificationCode,
      {
        body: { email, purpose },
      }
    ),

  updateProfile: (data: UpdateProfilePayload) =>
    api.call<typeof authContracts.updateProfile, AuthErrorPayload>(
      authContracts.updateProfile,
      { body: data }
    ),

  updateNotifications: (data: UpdateNotificationsPayload) =>
    api.call<typeof authContracts.updateNotifications, AuthErrorPayload>(
      authContracts.updateNotifications,
      { body: data }
    ),

  regenerateAlias: () =>
    api.call(authContracts.regenerateAlias),

  logout: () =>
    api.call(authContracts.logout),
};
