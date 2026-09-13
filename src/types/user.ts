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

export interface NotificationPreferences {
  enabled: boolean;
  time: string; // "18:00" (6 PM), "20:00" (8 PM), etc.
  frequency: NotificationFrequency;
  browserPermission: NotificationPermissionState;
}

export interface User {
  id: number | string;
  email: string;
  displayName?: string; // Unique, changeable display name
  anonymousAlias: string; // Unique, changeable anonymous persona
  useAlias: boolean; // Toggle whether alias is active (true) or display name is used (false)
  isGuest: boolean;
  isEmailVerified?: boolean;
  avatarColor: string;
  city?: string;
  createdAt: string;
  notificationSettings: NotificationPreferences;
}
