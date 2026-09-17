import { WebPushSubscription } from './user';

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
