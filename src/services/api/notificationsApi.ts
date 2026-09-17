import { api } from '../apiClient';
import { TestNotificationPayload, TestNotificationResponse } from '../../types';

export const notificationsApi = {
  sendTestNotification: (payload: TestNotificationPayload) =>
    api.post<TestNotificationResponse>('/api/notifications/test', payload),
  getVapidPublicKey: () =>
    api.get<{ publicKey: string }>('/api/notifications/vapid-public-key'),
};
