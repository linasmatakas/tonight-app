import {
  NotificationPermissionState,
  NotificationPermissionStateEnum,
  BrowserNotificationResult,
} from '../types';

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

export const browserNotificationService = {
  supportsServiceWorker,
  supportsNotification,
  mapBrowserPermission,
  getNotificationPermission,
  requestBrowserNotificationPermission,
  showBrowserNotification,
};
