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

export interface NotificationPreferences {
  enabled: boolean;
  time: string; // "18:00" (6 PM), "20:00" (8 PM), etc.
  frequency: NotificationFrequency;
  browserPermission: NotificationPermissionState;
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
  notificationSettings: NotificationPreferences;
}
