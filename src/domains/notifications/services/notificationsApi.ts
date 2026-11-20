import { api } from '#shared/services/apiClient';
import { notificationsContracts } from '#shared/schemas/notifications';
import { TestNotificationPayload } from '#shared/types';

export const notificationsApi = {
  sendTestNotification: (payload: TestNotificationPayload) =>
    api.call(notificationsContracts.sendTestNotification, { body: payload }),

  getVapidPublicKey: () =>
    api.call(notificationsContracts.getVapidPublicKey),
};
