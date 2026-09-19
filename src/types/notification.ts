import { WebPushSubscription, NotificationPermissionState } from './user';

export interface BrowserNotificationResult {
  ok: boolean;
  permission?: NotificationPermissionState;
  error?: string;
}

export interface SubscribeWebPushResult {
  ok: boolean;
  subscription?: WebPushSubscription;
  error?: string;
}

export enum NotificationTimeEnum {
  KICKOFF_1800 = '18:00',
  PRIME_2000 = '20:00',
  LATE_2200 = '22:00',
}

export type NotificationTime = NotificationTimeEnum | `${NotificationTimeEnum}`;
export const NotificationTime = NotificationTimeEnum;

export interface NotificationMessageParams {
  time?: string;
  city?: string;
  slotsCount?: number;
  tag?: string;
}

export interface GeneratedNotificationPayload {
  title: string;
  body: string;
  icon: string;
  badge: string;
  tag: string;
  data: {
    url: string;
    slot?: string;
    city?: string;
  };
  timestamp: number;
}

export interface TestNotificationPayload {
  city: string;
  time?: string;
  subscription?: WebPushSubscription;
}

export interface TestNotificationResponse {
  notification: GeneratedNotificationPayload;
  webPushSent?: boolean;
  webPushError?: string;
}

export interface VapidPublicKeyResponse {
  publicKey: string;
}
