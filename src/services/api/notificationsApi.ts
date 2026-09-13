import { api } from '../apiClient';

export interface TestNotificationPayload {
  city: string;
}

export interface TestNotificationResponse {
  notification: {
    title: string;
    body: string;
    icon: string;
    badge: string;
    tag: string;
    data: { url: string };
    timestamp: number;
  };
}

export const notificationsApi = {
  sendTestNotification: (payload: TestNotificationPayload) =>
    api.post<TestNotificationResponse>('/api/notifications/test', payload),
};
