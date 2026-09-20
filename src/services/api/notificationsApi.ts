import { api } from '../apiClient';
import { TestNotificationPayload, TestNotificationResponse, VapidPublicKeyResponse } from '../../types';
import {
  testNotificationResponseSchema,
  vapidPublicKeyResponseSchema,
} from '../../schemas/validation';

export const notificationsApi = {
  sendTestNotification: (payload: TestNotificationPayload) =>
    api.post<TestNotificationResponse>('/api/notifications/test', payload, {
      schema: testNotificationResponseSchema,
    }),
  getVapidPublicKey: () =>
    api.get<VapidPublicKeyResponse>('/api/notifications/vapid-public-key', {
      schema: vapidPublicKeyResponseSchema,
    }),
};
