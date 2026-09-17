import { WebPushSubscription } from '../types';

export interface BrowserNotificationResult {
  ok: boolean;
  permission?: NotificationPermission;
  error?: string;
}

/**
 * Checks if the runtime environment supports Service Workers.
 */
export const supportsServiceWorker = (): boolean => {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
};

/**
 * Checks if the runtime environment supports the Web Notifications API.
 */
export const supportsNotification = (): boolean => {
  return typeof window !== 'undefined' && 'Notification' in window;
};

/**
 * Gets current notification permission safely.
 */
export const getNotificationPermission = (): NotificationPermission => {
  if (supportsNotification()) {
    return Notification.permission;
  }
  return 'default';
};

/**
 * Ensures Service Worker is registered for reliable notification handling.
 */
export const registerNotificationServiceWorker = async (): Promise<ServiceWorkerRegistration | undefined> => {
  if (!supportsServiceWorker()) {
    return undefined;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return registration;
  } catch {
    return undefined;
  }
};

/**
 * Converts a URL-safe base64 string to a Uint8Array for VAPID applicationServerKey.
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Subscribes the current device to Web Push using the server's VAPID key.
 * Returns the subscription metadata or undefined if push is unsupported or denied.
 */
export const subscribeToWebPush = async (): Promise<WebPushSubscription | undefined> => {
  if (!supportsServiceWorker() || !('PushManager' in window)) {
    return undefined;
  }

  try {
    const reg = await registerNotificationServiceWorker();
    if (!reg) {
      return undefined;
    }

    const readyReg = await navigator.serviceWorker.ready;
    if (!readyReg.pushManager) {
      return undefined;
    }

    // Check for existing subscription first
    const existing = await readyReg.pushManager.getSubscription();
    if (existing) {
      const json = existing.toJSON();
      if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
        return {
          endpoint: json.endpoint,
          expirationTime: json.expirationTime || undefined,
          keys: {
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
          },
        };
      }
    }

    // Fetch server VAPID key
    const resp = await fetch('/api/notifications/vapid-public-key');
    if (!resp.ok) {
      return undefined;
    }
    const { publicKey } = await resp.json();
    if (!publicKey) {
      return undefined;
    }

    const convertedVapidKey = urlBase64ToUint8Array(publicKey);
    const newSub = await readyReg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertedVapidKey,
    });

    const subJson = newSub.toJSON();
    if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
      return {
        endpoint: subJson.endpoint,
        expirationTime: subJson.expirationTime || undefined,
        keys: {
          p256dh: subJson.keys.p256dh,
          auth: subJson.keys.auth,
        },
      };
    }
    return undefined;
  } catch (err) {
    console.warn('Could not register Web Push subscription:', err);
    return undefined;
  }
};

/**
 * Unsubscribes from Web Push on this device.
 */
export const unsubscribeFromWebPush = async (): Promise<boolean> => {
  if (!supportsServiceWorker() || !('PushManager' in window)) {
    return false;
  }
  try {
    const readyReg = await navigator.serviceWorker.ready;
    const sub = await readyReg.pushManager.getSubscription();
    if (sub) {
      return await sub.unsubscribe();
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Safely requests browser notification permission and registers service worker.
 */
export const requestBrowserNotificationPermission = async (): Promise<BrowserNotificationResult> => {
  if (!supportsNotification()) {
    return { ok: false, error: 'Web notifications not supported in this browser environment' };
  }

  try {
    let permission: NotificationPermission;

    const reqResult = Notification.requestPermission();
    if (reqResult && typeof (reqResult as Promise<NotificationPermission>).then === 'function') {
      permission = await reqResult;
    } else {
      permission = await new Promise<NotificationPermission>((resolve) => {
        Notification.requestPermission((p) => resolve(p));
      });
    }

    if (permission === 'granted') {
      await registerNotificationServiceWorker();
    }
    return { ok: true, permission };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Notification permission request failed';
    return { ok: false, error: message };
  }
};

/**
 * Safely triggers a browser notification via Service Worker registration when available,
 * falling back to new Notification() for standard browser execution.
 */
export const showBrowserNotification = async (
  title: string,
  options?: NotificationOptions
): Promise<boolean> => {
  if (!supportsNotification() || Notification.permission !== 'granted') {
    return false;
  }

  if (supportsServiceWorker()) {
    try {
      const registration = await navigator.serviceWorker.ready;
      if (registration && 'showNotification' in registration) {
        await registration.showNotification(title, options);
        return true;
      }
    } catch {
      // Fall through to standard Notification
    }
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
};
