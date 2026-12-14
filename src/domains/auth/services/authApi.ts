import { api } from '#shared/services/apiClient';
import { authContracts } from '#shared/schemas/auth';
import { placesContracts } from '#shared/schemas/places';
import { VerificationPurpose, RegisterRequestPayload, UpdateProfilePayload, AuthErrorPayload } from '#shared/types';

export const authApi = {
  getCurrentUser: (cancelGroup?: string) =>
    api.call<typeof authContracts.getCurrentUser, AuthErrorPayload>(authContracts.getCurrentUser, {
      cancelGroup,
    }),

  loginWithEmail: (email: string, password?: string) =>
    api.call<typeof authContracts.loginWithEmail, AuthErrorPayload>(authContracts.loginWithEmail, {
      body: { email, password: password ?? '' },
    }),

  loginWithCode: (email: string, verificationCode: string) =>
    api.call<typeof authContracts.loginWithCode, AuthErrorPayload>(authContracts.loginWithCode, {
      body: { email, verificationCode },
    }),

  resetPassword: (email: string, verificationCode: string, newPassword: string) =>
    api.call<typeof authContracts.resetPassword, AuthErrorPayload>(authContracts.resetPassword, {
      body: { email, verificationCode, newPassword },
    }),

  registerWithEmail: (data: RegisterRequestPayload) =>
    api.call<typeof authContracts.registerWithEmail, AuthErrorPayload>(authContracts.registerWithEmail, { body: data }),

  sendVerificationCode: (email: string, purpose?: VerificationPurpose) =>
    api.call<typeof authContracts.sendVerificationCode, AuthErrorPayload>(authContracts.sendVerificationCode, {
      body: { email, purpose },
    }),

  updateProfile: (data: UpdateProfilePayload) =>
    api.call<typeof authContracts.updateProfile, AuthErrorPayload>(authContracts.updateProfile, {
      body: data,
    }),

  regenerateAlias: () => api.call(authContracts.regenerateAlias),

  logout: (token?: string) => api.call(authContracts.logout, { token }),

  deleteAccount: (confirmEmail: string) =>
    api.call<typeof authContracts.deleteAccount, AuthErrorPayload>(authContracts.deleteAccount, {
      body: { confirmEmail },
    }),

  autocompleteCities: (query: string, cancelGroup?: string) => {
    const trimmed = query.trim();
    return api.call(placesContracts.autocompleteCities, {
      query: trimmed ? { q: trimmed } : {},
      cancelGroup,
    });
  },
};
