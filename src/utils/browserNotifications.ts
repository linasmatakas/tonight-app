export interface BrowserNotificationResult {
  ok: boolean;
  permission?: NotificationPermission;
  error?: string;
}

/**
 * Safely requests browser notification permission without throwing exceptions.
 * Respects iframe permissions policy and environments lacking Notification API.
 */
export const requestBrowserNotificationPermission = async (): Promise<BrowserNotificationResult> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, error: 'Web notifications not supported in this browser environment' };
  }
  try {
    const permission = await Notification.requestPermission();
    return { ok: true, permission };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Notification permission request failed';
    return { ok: false, error: message };
  }
};

/**
 * Safely triggers a browser notification if permitted, without throwing or warning.
 */
export const showBrowserNotification = (
  title: string,
  options?: NotificationOptions
): boolean => {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
};
