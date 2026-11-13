import { z } from 'zod';
import {
  GeneratedNotificationPayload,
  TestNotificationResponse,
  VapidPublicKeyResponse,
} from '#shared/types';
import { pushSubscriptionSchema } from './common';
import { ContractDomain, createContractGroup } from './contractDsl';

export const getVapidPublicKeyResponseSchema = z.object({
  publicKey: z.string(),
}) satisfies z.ZodType<VapidPublicKeyResponse>;

export const generatedNotificationPayloadSchema = z.object({
  title: z.string(),
  body: z.string(),
  icon: z.string(),
  badge: z.string(),
  tag: z.string(),
  data: z.object({
    url: z.string(),
    slot: z.string().optional(),
    city: z.string().optional(),
  }),
  timestamp: z.number(),
}) satisfies z.ZodType<GeneratedNotificationPayload>;

export const sendTestNotificationRequestSchema = z.object({
  city: z.string().optional(),
  time: z.string().optional(),
  subscription: pushSubscriptionSchema.optional(),
});

export const sendTestNotificationResponseSchema = z.object({
  notification: generatedNotificationPayloadSchema,
  webPushSent: z.boolean().optional(),
  webPushError: z.string().optional(),
}) satisfies z.ZodType<TestNotificationResponse>;

export const getSchedulerStatusResponseSchema = z.object({
  running: z.boolean(),
  intervalMs: z.number(),
  lastCheckIso: z.string().optional(),
  eligibleUsersCount: z.number(),
});

export const checkNotificationsNowRequestSchema = z.object({
  time: z.string().optional(),
});

export const checkNotificationsNowResponseSchema = z.object({
  dispatchedCount: z.number(),
  dispatched: z.array(z.string()),
  status: getSchedulerStatusResponseSchema,
});

export const notificationsContracts = createContractGroup(
  ContractDomain.NOTIFICATIONS,
  '/api/notifications',
  (r) => ({
    getVapidPublicKey: r.get('/vapid-public-key', 'Retrieve server VAPID public key for browser push subscription', {
      response: getVapidPublicKeyResponseSchema,
    }),
    sendTestNotification: r.post('/test', 'Push notification test simulation & direct web-push trigger', {
      body: sendTestNotificationRequestSchema,
      response: sendTestNotificationResponseSchema,
    }),
    getSchedulerStatus: r.get('/status', 'Diagnostic status of background timezone-aware reminder scheduler', {
      response: getSchedulerStatusResponseSchema,
    }),
    checkNotificationsNow: r.post('/check-now', 'Force scheduler check for custom time matching', {
      body: checkNotificationsNowRequestSchema,
      response: checkNotificationsNowResponseSchema,
    }),
  })
);
