import { WebPushSubscription, NotificationPermissionState, NotificationPermissionStateEnum } from '../types';
import { notificationsApi } from '../services/api';

export interface BrowserNotificationResult {
  ok: boolean;
  permission?: NotificationPermissionState;
  error?: string;
}

export interface SubscribeWebPushResult {
  ok: boolean;
  subscription?: WebPushSubscription;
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
 * Maps raw browser permission string to strongly typed NotificationPermissionState enum
 */
export const mapBrowserPermission = (raw?: string): NotificationPermissionState => {
  if (raw === 'granted') {
    return NotificationPermissionStateEnum.GRANTED;
  }
  if (raw === 'denied') {
    return NotificationPermissionStateEnum.DENIED;
  }
  return NotificationPermissionStateEnum.DEFAULT;
};

/**
 * Gets current notification permission safely.
 */
export const getNotificationPermission = (): NotificationPermissionState => {
  if (supportsNotification()) {
    return mapBrowserPermission(Notification.permission);
  }
  return NotificationPermissionStateEnum.DEFAULT;
};

/**
 * Registers the Service Worker on-demand for push notifications.
 */
export const registerNotificationServiceWorker = async (): Promise<ServiceWorkerRegistration | undefined> => {
  if (!supportsServiceWorker()) {
    return undefined;
  }
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' });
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

  const readyReg = await navigator.serviceWorker.ready;
  if (!readyReg.pushManager) {
    return {
      ok: false,
      error: 'Push manager is unavailable on this device.',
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

  try {
    const convertedVapidKey = urlBase64ToUint8Array(vapidRes.data.publicKey);
    const newSub = await readyReg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertedVapidKey,
    });

    const subJson = newSub.toJSON();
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
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Web push subscription failed.';
    return {
      ok: false,
      error: message,
    };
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
 * Safely requests browser notification permission.
 */
export const requestBrowserNotificationPermission = async (): Promise<BrowserNotificationResult> => {
  if (!supportsNotification()) {
    return { ok: false, error: 'Web notifications not supported in this browser environment' };
  }

  try {
    const rawPermission = await Notification.requestPermission();
    return { ok: true, permission: mapBrowserPermission(rawPermission) };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Notification permission request failed';
    return { ok: false, error: message };
  }
};

/**
 * Triggers a browser notification via Service Worker registration when available,
 * falling back to new Notification() for standard browser execution.
 */
export const showBrowserNotification = async (
  title: string,
  options?: NotificationOptions
): Promise<boolean> => {
  if (!supportsNotification() || getNotificationPermission() !== NotificationPermissionStateEnum.GRANTED) {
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
