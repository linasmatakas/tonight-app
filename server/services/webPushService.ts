import webpush from 'web-push';
import type { WebPushSubscription } from '#shared/types';

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

let cachedKeys: VapidKeys | undefined;

/**
 * Loads VAPID keys from `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` environment variables,
 * falling back to an ephemeral in-memory keypair in local development.
 */
export function getOrCreateVapidKeys(): VapidKeys {
  if (cachedKeys) {
    return cachedKeys;
  }

  const envPublic = (process.env.VAPID_PUBLIC_KEY ?? '').trim();
  const envPrivate = (process.env.VAPID_PRIVATE_KEY ?? '').trim();

  cachedKeys = envPublic && envPrivate ? { publicKey: envPublic, privateKey: envPrivate } : webpush.generateVAPIDKeys();

  webpush.setVapidDetails('mailto:notifications@tonight.app', cachedKeys.publicKey, cachedKeys.privateKey);

  return cachedKeys;
}

/**
 * Returns the public VAPID key for browser push subscription.
 */
export function getVapidPublicKey(): string {
  return getOrCreateVapidKeys().publicKey;
}

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    [key: string]: unknown;
  };
}

/**
 * Dispatches an encrypted Web Push notification directly to a browser push endpoint.
 */
export async function sendWebPushNotification(
  subscription: WebPushSubscription,
  payload: PushPayload,
): Promise<{ success: boolean; shouldUnsubscribe?: boolean; error?: string }> {
  getOrCreateVapidKeys();

  try {
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    };

    await webpush.sendNotification(
      pushSubscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: payload.icon || '/favicon.ico',
        badge: payload.badge || '/favicon.ico',
        tag: payload.tag || 'tonight-reminder',
        data: payload.data || { url: '/' },
      }),
    );

    return { success: true };
  } catch (err: unknown) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    // 404 (Not Found) or 410 (Gone) indicates the subscription has expired or user revoked it
    if (statusCode === 404 || statusCode === 410) {
      return { success: false, shouldUnsubscribe: true, error: 'Subscription expired or revoked' };
    }

    const message = err instanceof Error ? err.message : 'Unknown Web Push delivery error';
    return { success: false, error: message };
  }
}
