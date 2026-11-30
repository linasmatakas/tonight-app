import { SubscribeWebPushResult } from '#shared/types';
import { toErrorMessage, tryAsync } from '#shared/utils/result';
import { notificationsApi } from './notificationsApi';

export const SERVICE_WORKER_TIMEOUT_MS = 6000;

/**
 * Checks if the runtime environment supports Service Workers.
 */
export const supportsServiceWorker = (): boolean => {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
};

/**
 * Bounds navigator.serviceWorker.ready with a defensive timeout
 * to prevent hanging forever in unsupported or blocked contexts.
 */
export const getReadyServiceWorker = async (
  timeoutMs: number = SERVICE_WORKER_TIMEOUT_MS
): Promise<ServiceWorkerRegistration | undefined> => {
  if (!supportsServiceWorker()) {
    return undefined;
  }
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<undefined>((resolve) => {
    timerId = setTimeout(() => resolve(undefined), timeoutMs);
  });
  const readyRes = await tryAsync(() =>
    Promise.race([navigator.serviceWorker.ready, timeoutPromise])
  );
  if (timerId !== undefined) {
    clearTimeout(timerId);
  }
  return readyRes.ok ? readyRes.data : undefined;
};

/**
 * Registers the Service Worker on-demand for push notifications.
 */
export const registerNotificationServiceWorker = async (): Promise<ServiceWorkerRegistration | undefined> => {
  if (!supportsServiceWorker()) {
    return undefined;
  }
  const regRes = await tryAsync(() =>
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
  );
  return regRes.ok ? regRes.data : undefined;
};

/**
 * Converts a URL-safe base64 string to a Uint8Array for VAPID applicationServerKey.
 */
const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

/**
 * Subscribes the current device to Web Push using the server's VAPID key.
 * Returns an explicit Result contract with either the subscription metadata or an error explanation.
 */
export const subscribeToWebPush = async (): Promise<SubscribeWebPushResult> => {
  if (!supportsServiceWorker() || !('PushManager' in window)) {
    return {
      ok: false,
      error: 'Web Push is not supported in this browser.',
    };
  }

  const reg = await registerNotificationServiceWorker();
  if (!reg) {
    return {
      ok: false,
      error: 'Failed to register notification background worker.',
    };
  }

  const readyReg = await getReadyServiceWorker();
  if (!readyReg || !readyReg.pushManager) {
    return {
      ok: false,
      error: !readyReg
        ? 'Service worker timed out before becoming active.'
        : 'Push manager is unavailable on this device.',
    };
  }

  // Check for existing subscription first
  const existing = await readyReg.pushManager.getSubscription();
  if (existing) {
    const json = existing.toJSON();
    if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
      return {
        ok: true,
        subscription: {
          endpoint: json.endpoint,
          expirationTime: json.expirationTime || undefined,
          keys: {
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
          },
        },
      };
    }
  }

  // Fetch server VAPID key via apiClient
  const vapidRes = await notificationsApi.getVapidPublicKey();
  if (!vapidRes.ok || !vapidRes.data.publicKey) {
    return {
      ok: false,
      error: 'Server notification credentials could not be loaded.',
    };
  }

  const subRes = await tryAsync(
    async () => {
      const convertedVapidKey = urlBase64ToUint8Array(vapidRes.data.publicKey);
      return await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey,
      });
    },
    (error) => toErrorMessage(error, 'Web push subscription failed.')
  );

  if (!subRes.ok) {
    return {
      ok: false,
      error: subRes.error,
    };
  }

  const subJson = subRes.data.toJSON();
  if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
    return {
      ok: true,
      subscription: {
        endpoint: subJson.endpoint,
        expirationTime: subJson.expirationTime || undefined,
        keys: {
          p256dh: subJson.keys.p256dh,
          auth: subJson.keys.auth,
        },
      },
    };
  }

  return {
    ok: false,
    error: 'Browser generated an incomplete push subscription format.',
  };
};

/**
 * Unsubscribes from Web Push on this device.
 */
export const unsubscribeFromWebPush = async (): Promise<boolean> => {
  if (!supportsServiceWorker() || !('PushManager' in window)) {
    return false;
  }
  const unsubRes = await tryAsync(async () => {
    const readyReg = await getReadyServiceWorker();
    if (!readyReg || !readyReg.pushManager) {
      return false;
    }
    const sub = await readyReg.pushManager.getSubscription();
    if (sub) {
      return await sub.unsubscribe();
    }
    return true;
  });
  return unsubRes.ok ? unsubRes.data : false;
};
