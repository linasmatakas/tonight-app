import { Router } from 'express';
import {
  getSchedulerStatus,
  checkScheduledNotifications,
} from '../services/notificationScheduler';
import {
  getVapidPublicKey,
  sendWebPushNotification,
} from '../services/webPushService';
import { WebPushSubscription } from '#shared/types';
import { notificationsContracts } from '#shared/schemas/notifications';
import { buildEveningReminderNotification } from '#shared/utils/notificationMessage';
import { bindContractRoute } from '../middleware/contractMiddleware';

export const notificationRouter = Router();

// Retrieve server VAPID public key for browser push subscription
bindContractRoute(
  notificationRouter,
  notificationsContracts.getVapidPublicKey,
  (_req, res) => {
    res.json({ publicKey: getVapidPublicKey() });
  }
);

// Push notification test simulation & direct web-push trigger
bindContractRoute(
  notificationRouter,
  notificationsContracts.sendTestNotification,
  async (_req, res, { body }) => {
    const city = body.city || 'your city';
    const time = body.time || '18:00';
    const subscription = body.subscription as WebPushSubscription | undefined;

    const notification = buildEveningReminderNotification({
      city,
      time,
      tag: 'tonight-reminder-test',
    });

    let webPushSent = false;
    let webPushError: string | undefined;

    if (subscription && subscription.endpoint && subscription.keys) {
      const pushResult = await sendWebPushNotification(subscription, {
        title: notification.title,
        body: notification.body,
        tag: notification.tag,
        data: notification.data,
      });
      webPushSent = pushResult.success;
      webPushError = pushResult.error;
    }

    res.json({
      notification,
      webPushSent,
      webPushError,
    });
  }
);

// Diagnostic status of background timezone-aware reminder scheduler
bindContractRoute(
  notificationRouter,
  notificationsContracts.getSchedulerStatus,
  (_req, res) => {
    res.json(getSchedulerStatus());
  }
);

// Force scheduler check (useful for testing custom time matching)
bindContractRoute(
  notificationRouter,
  notificationsContracts.checkNotificationsNow,
  (_req, res, { body }) => {
    const customIsoDate = body.time ? new Date(body.time) : undefined;
    const dispatched = checkScheduledNotifications(customIsoDate);
    res.json({
      dispatchedCount: dispatched.length,
      dispatched,
      status: getSchedulerStatus(),
    });
  }
);
