import { AvatarColor } from './ui';
import { UserLocation } from './city';

export enum NotificationFrequency {
  DAILY = 'daily',
  WEEKENDS = 'weekends',
}

export enum NotificationPermissionState {
  DEFAULT = 'default',
  GRANTED = 'granted',
  DENIED = 'denied',
}

export enum VerificationPurpose {
  REGISTER = 'register',
  LOGIN_CODE = 'login_code',
  RESET_PASSWORD = 'reset_password',
}

export enum LoginFlowMode {
  PASSWORD = 'password',
  EMAIL_CODE = 'email_code',
}

export enum PasswordStrengthLabel {
  TOO_WEAK = 'Too Weak',
  WEAK = 'Weak',
  FAIR = 'Fair',
  GOOD = 'Good',
  STRONG = 'Strong',
}

export enum AuthFormField {
  EMAIL = 'email',
  PASSWORD = 'password',
  CODE = 'code',
  ALIAS = 'alias',
  DISPLAY_NAME = 'displayName',
  GENERAL = 'general',
}

export enum AuthErrorCode {
  REGISTRATION_REQUIRED = 'REGISTRATION_REQUIRED',
  EMAIL_VERIFICATION_REQUIRED = 'EMAIL_VERIFICATION_REQUIRED',
  VERIFICATION_REQUIRED = 'VERIFICATION_REQUIRED',
  VERIFICATION_EXPIRED = 'VERIFICATION_EXPIRED',
  VERIFICATION_LOCKED = 'VERIFICATION_LOCKED',
  VERIFICATION_INVALID = 'VERIFICATION_INVALID',
  VERIFICATION_NOT_FOUND = 'VERIFICATION_NOT_FOUND',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  USER_EXISTS = 'USER_EXISTS',
  INVALID_CODE = 'INVALID_CODE',
  CODE_EXPIRED = 'CODE_EXPIRED',
  UNAUTHORIZED = 'UNAUTHORIZED',
}

export interface AuthDomainError {
  field: AuthFormField;
  message: string;
  code?: AuthErrorCode;
  requiresRegistration?: boolean;
  requiresVerification?: boolean;
}

export interface AuthErrorPayload {
  error?: string;
  code?: AuthErrorCode;
  field?: AuthFormField | string;
  retryAfter?: number;
}

export interface PasswordRuleCheck {
  id: string;
  label: string;
  met: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  strengthLabel: PasswordStrengthLabel;
  rules: PasswordRuleCheck[];
  errorMessage?: string;
}

export interface WebPushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface WebPushSubscription {
  endpoint: string;
  expirationTime?: number;
  keys: WebPushSubscriptionKeys;
}

export interface NotificationPreferences {
  time: string; // "18:00" (6 PM), "20:00" (8 PM), or custom "HH:MM"
  frequency: NotificationFrequency;
  browserPermission: NotificationPermissionState;
  timezone: string; // IANA timezone e.g. "America/New_York", "Europe/London"
  lastNotifiedDate?: string; // YYYY-MM-DD deduplication marker
  lastNotifiedSlot?: string; // YYYY-MM-DD_HH:MM slot marker to allow testing different times
  pushSubscription?: WebPushSubscription;
}

export interface User {
  id: number;
  email: string;
  displayName?: string; // Unique, changeable display name
  anonymousAlias: string; // Unique, changeable anonymous persona
  useAlias: boolean; // Toggle whether alias is active (true) or display name is used (false)
  isGuest: boolean;
  isEmailVerified?: boolean;
  avatarColor: AvatarColor;
  location: UserLocation;
  createdAt: Date;
  notificationsEnabled: boolean;
  notificationSettings?: NotificationPreferences;
}

export interface AuthUserResponse {
  user: User;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface RegisterRequestPayload {
  email: string;
  password: string;
  verificationCode: string;
  displayName?: string;
  alias?: string;
  useAlias?: boolean;
  cityToken: string;
}

export interface SendVerificationCodeResponse {
  code?: string;
  emailSent?: boolean;
  deliveryWarning?: string;
  error?: string;
  retryAfter?: number;
  deliveredViaResend?: boolean;
  expiresInSeconds?: number;
}

export interface UpdateProfilePayload {
  displayName?: string;
  anonymousAlias?: string;
  useAlias?: boolean;
  avatarColor?: AvatarColor;
  cityToken?: string;
}

export interface UpdateProfileResponse {
  user: User;
}

export interface UpdateNotificationsPayload {
  enabled?: boolean;
  time?: string;
  frequency?: NotificationFrequency;
  browserPermission?: NotificationPermissionState;
  timezone?: string;
  pushSubscription?: WebPushSubscription;
}

export interface UpdateNotificationsResponse {
  user: User;
  notificationsEnabled: boolean;
  notificationSettings?: NotificationPreferences;
}

export interface RegenerateAliasResponse {
  alias: string;
  user?: User;
}

export type LogoutResponse = Record<string, never>;
export type DeleteAccountResponse = Record<string, never>;
