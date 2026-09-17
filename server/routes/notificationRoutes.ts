import { Router, Request, Response } from 'express';
import {
  getSchedulerStatus,
  checkScheduledNotifications,
} from '../services/notificationScheduler';
import {
  getVapidPublicKey,
  sendWebPushNotification,
} from '../services/webPushService';
import { WebPushSubscription } from '../../src/types';
import { buildEveningReminderNotification } from '../../src/utils/notificationMessage';

export const notificationRouter = Router();

// Retrieve server VAPID public key for browser push subscription
notificationRouter.get('/vapid-public-key', (_req: Request, res: Response) => {
  res.json({ publicKey: getVapidPublicKey() });
});

// Push notification test simulation & direct web-push trigger
notificationRouter.post('/test', async (req: Request, res: Response) => {
  const city = (req.body.city as string | undefined) || 'your city';
  const time = (req.body.time as string | undefined) || '18:00';
  const subscription = req.body.subscription as WebPushSubscription | undefined;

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
});

// Diagnostic status of background timezone-aware reminder scheduler
notificationRouter.get('/status', (_req: Request, res: Response) => {
  res.json(getSchedulerStatus());
});

// Force scheduler check (useful for testing custom time matching)
notificationRouter.post('/check-now', (req: Request, res: Response) => {
  const customIsoDate = req.body.time ? new Date(req.body.time) : undefined;
  const dispatched = checkScheduledNotifications(customIsoDate);
  res.json({
    success: true,
    dispatchedCount: dispatched.length,
    dispatched,
    status: getSchedulerStatus(),
  });
});
