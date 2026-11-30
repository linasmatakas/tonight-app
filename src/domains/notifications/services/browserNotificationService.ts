import {
  NotificationPermissionState,
  BrowserNotificationResult,
} from '#shared/types';
import { toErrorMessage, tryAsync, trySync } from '#shared/utils/result';
import {
  getReadyServiceWorker,
  supportsServiceWorker,
} from './browserPushService';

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
    return NotificationPermissionState.GRANTED;
  }
  if (raw === 'denied') {
    return NotificationPermissionState.DENIED;
  }
  return NotificationPermissionState.DEFAULT;
};

/**
 * Gets current notification permission safely.
 */
export const getNotificationPermission = (): NotificationPermissionState => {
  if (supportsNotification()) {
    return mapBrowserPermission(Notification.permission);
  }
  return NotificationPermissionState.DEFAULT;
};

/**
 * Safely requests browser notification permission.
 */
export const requestBrowserNotificationPermission = async (): Promise<BrowserNotificationResult> => {
  if (!supportsNotification()) {
    return { ok: false, error: 'Web notifications not supported in this browser environment' };
  }

  const res = await tryAsync(
    () => Notification.requestPermission(),
    (error) => toErrorMessage(error, 'Notification permission request failed')
  );
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, permission: mapBrowserPermission(res.data) };
};

/**
 * Triggers a browser notification via Service Worker registration when available,
 * falling back to new Notification() for standard browser execution.
 */
export const showBrowserNotification = async (
  title: string,
  options?: NotificationOptions
): Promise<boolean> => {
  if (!supportsNotification() || getNotificationPermission() !== NotificationPermissionState.GRANTED) {
    return false;
  }

  if (supportsServiceWorker()) {
    const swRes = await tryAsync(async () => {
      const registration = await getReadyServiceWorker(3000);
      if (registration && 'showNotification' in registration) {
        await registration.showNotification(title, options);
        return true;
      }
      return false;
    });
    if (swRes.ok && swRes.data) {
      return true;
    }
  }

  const directRes = trySync(() => new Notification(title, options));
  return directRes.ok;
};
