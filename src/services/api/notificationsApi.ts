import { api } from '../apiClient';
import { TestNotificationPayload, TestNotificationResponse, VapidPublicKeyResponse } from '../../types';

export const notificationsApi = {
  sendTestNotification: (payload: TestNotificationPayload) =>
    api.post<TestNotificationResponse>('/api/notifications/test', payload),
  getVapidPublicKey: () =>
    api.get<VapidPublicKeyResponse>('/api/notifications/vapid-public-key'),
};
