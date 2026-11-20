import { api } from '#shared/services/apiClient';
import { authContracts } from '#shared/schemas/auth';
import { notificationsContracts } from '#shared/schemas/notifications';
import {
  AuthErrorPayload,
  TestNotificationPayload,
  UpdateNotificationsPayload,
} from '#shared/types';

export const notificationsApi = {
  updatePreferences: (payload: UpdateNotificationsPayload) =>
    api.call<typeof authContracts.updateNotifications, AuthErrorPayload>(
      authContracts.updateNotifications,
      { body: payload }
    ),

  sendTestNotification: (payload: TestNotificationPayload) =>
    api.call(notificationsContracts.sendTestNotification, { body: payload }),

  getVapidPublicKey: () =>
    api.call(notificationsContracts.getVapidPublicKey),
};
