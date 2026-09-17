import fs from 'fs';
import path from 'path';
import webpush from 'web-push';
import { DATA_DIR } from '../db';
import { WebPushSubscription } from '../../src/types';

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

const VAPID_FILE = path.join(DATA_DIR, 'vapid.json');

let cachedKeys: VapidKeys | undefined;

/**
 * Loads or generates persistent VAPID keys.
 */
export function getOrCreateVapidKeys(): VapidKeys {
  if (cachedKeys) {
    return cachedKeys;
  }

  try {
    if (fs.existsSync(VAPID_FILE)) {
      const raw = fs.readFileSync(VAPID_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed.publicKey && parsed.privateKey) {
        cachedKeys = parsed;
        webpush.setVapidDetails(
          'mailto:notifications@tonight.app',
          cachedKeys!.publicKey,
          cachedKeys!.privateKey
        );
        return cachedKeys!;
      }
    }
  } catch (err) {
    console.warn('Could not read vapid.json, generating fresh keys:', err);
  }

  // Generate new standard VAPID keypair
  const newKeys = webpush.generateVAPIDKeys();
  cachedKeys = {
    publicKey: newKeys.publicKey,
    privateKey: newKeys.privateKey,
  };

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(VAPID_FILE, JSON.stringify(cachedKeys, undefined, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist vapid.json to disk:', err);
  }

  webpush.setVapidDetails(
    'mailto:notifications@tonight.app',
    cachedKeys.publicKey,
    cachedKeys.privateKey
  );

  return cachedKeys;
}

// Initialize VAPID details on module load
getOrCreateVapidKeys();

/**
 * Returns the public VAPID key for browser subscription.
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
 * Returns true if sent successfully, or false if the subscription is expired or unreachable.
 */
export async function sendWebPushNotification(
  subscription: WebPushSubscription,
  payload: PushPayload
): Promise<{ success: boolean; shouldUnsubscribe?: boolean; error?: string }> {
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
      })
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
