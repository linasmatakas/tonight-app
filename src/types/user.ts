export enum NotificationFrequencyEnum {
  DAILY = 'daily',
  WEEKENDS = 'weekends',
}

export type NotificationFrequency = NotificationFrequencyEnum | `${NotificationFrequencyEnum}`;
export const NotificationFrequency = NotificationFrequencyEnum;

export enum NotificationPermissionStateEnum {
  DEFAULT = 'default',
  GRANTED = 'granted',
  DENIED = 'denied',
}

export type NotificationPermissionState = NotificationPermissionStateEnum | `${NotificationPermissionStateEnum}`;
export const NotificationPermissionState = NotificationPermissionStateEnum;

export enum VerificationPurposeEnum {
  REGISTER = 'register',
  VERIFY = 'verify',
}

export type VerificationPurpose = VerificationPurposeEnum | `${VerificationPurposeEnum}`;
export const VerificationPurpose = VerificationPurposeEnum;

export enum PasswordStrengthLabelEnum {
  TOO_WEAK = 'Too Weak',
  WEAK = 'Weak',
  FAIR = 'Fair',
  GOOD = 'Good',
  STRONG = 'Strong',
}

export type PasswordStrengthLabel = PasswordStrengthLabelEnum | `${PasswordStrengthLabelEnum}`;
export const PasswordStrengthLabel = PasswordStrengthLabelEnum;

export enum AuthFormFieldEnum {
  EMAIL = 'email',
  PASSWORD = 'password',
  CODE = 'code',
  ALIAS = 'alias',
  DISPLAY_NAME = 'displayName',
  GENERAL = 'general',
}

export type AuthFormField = AuthFormFieldEnum | `${AuthFormFieldEnum}`;
export const AuthFormField = AuthFormFieldEnum;

export enum AuthErrorCodeEnum {
  REGISTRATION_REQUIRED = 'REGISTRATION_REQUIRED',
  EMAIL_VERIFICATION_REQUIRED = 'EMAIL_VERIFICATION_REQUIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  USER_EXISTS = 'USER_EXISTS',
  INVALID_CODE = 'INVALID_CODE',
  CODE_EXPIRED = 'CODE_EXPIRED',
  UNAUTHORIZED = 'UNAUTHORIZED',
}

export type AuthErrorCode = AuthErrorCodeEnum | `${AuthErrorCodeEnum}`;
export const AuthErrorCode = AuthErrorCodeEnum;

export interface AuthDomainError {
  field: AuthFormField;
  message: string;
  code?: AuthErrorCode;
  requiresRegistration?: boolean;
  requiresVerification?: boolean;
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
  avatarColor: string;
  city?: string;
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
}

export interface SendVerificationCodeResponse {
  success: boolean;
  code?: string;
  message?: string;
  emailSent?: boolean;
  deliveryWarning?: string;
  error?: string;
  retryAfter?: number;
}

export interface VerifyEmailCodeResponse {
  success: boolean;
  error?: string;
}

export interface UpdateProfilePayload {
  displayName?: string;
  anonymousAlias?: string;
  useAlias?: boolean;
  avatarColor?: string;
  city?: string;
}

export interface UpdateProfileResponse {
  success: boolean;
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
  success: boolean;
  user: User;
  notificationsEnabled: boolean;
  notificationSettings?: NotificationPreferences;
}

export interface RegenerateAliasResponse {
  success: boolean;
  alias: string;
}

export interface LogoutResponse {
  success: boolean;
}
