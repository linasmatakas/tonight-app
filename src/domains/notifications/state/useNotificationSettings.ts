import { useState, useCallback } from 'react';
import {
  NotificationFrequency,
  NotificationPermissionState,
  NotificationTime,
  UpdateNotificationsPayload,
  User,
} from '#shared/types';
import { notificationsApi } from '../services/notificationsApi';
import {
  getNotificationPermission,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  supportsNotification,
} from '../services/browserNotificationService';
import {
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../services/browserPushService';

export enum NotificationToggleOutcome {
  DISABLED = 'disabled',
  GRANTED = 'granted',
  DENIED = 'denied',
  DISMISSED = 'dismissed',
  ENABLED_WITHOUT_BROWSER_API = 'enabled_without_browser_api',
}

export interface SendTestNotificationOutcome {
  ok: boolean;
  dispatchedToBrowser?: boolean;
  pushWarning?: string;
  error?: string;
}

export interface SaveNotificationSettingsOutcome {
  ok: boolean;
  pushWarning?: string;
  error?: string;
}

export interface UseNotificationSettingsParams {
  user?: User;
  city: string;
  savePreferences: (
    payload: UpdateNotificationsPayload
  ) => Promise<
    | { ok: true; user: User; error?: undefined }
    | { ok: false; user?: undefined; error: string }
  >;
}

export function useNotificationSettings({
  user,
  city,
  savePreferences,
}: UseNotificationSettingsParams) {
  const isGuest = !user;
  const isEnabledOnAccount = !isGuest && (user?.notificationsEnabled ?? false);

  const [isEnabled, setIsEnabled] = useState<boolean>(isEnabledOnAccount);
  const [reminderTime, setReminderTime] = useState<string>(
    user?.notificationSettings?.time || NotificationTime.KICKOFF_1800
  );
  const [frequency, setFrequency] = useState<NotificationFrequency>(
    user?.notificationSettings?.frequency || NotificationFrequency.DAILY
  );
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>(() => getNotificationPermission());

  const clientTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const selectedNotificationTime: NotificationTime | undefined =
    reminderTime === NotificationTime.KICKOFF_1800 ||
    reminderTime === NotificationTime.PRIME_2000 ||
    reminderTime === NotificationTime.LATE_2200
      ? reminderTime
      : undefined;

  const toggleNotifications =
    useCallback(async (): Promise<NotificationToggleOutcome> => {
      if (isEnabled) {
        setIsEnabled(false);
        return NotificationToggleOutcome.DISABLED;
      }

      if (supportsNotification()) {
        const res = await requestBrowserNotificationPermission();
        const perm = res.permission ?? getNotificationPermission();
        setPermissionState(perm);

        if (perm === NotificationPermissionState.DENIED) {
          setIsEnabled(false);
          return NotificationToggleOutcome.DENIED;
        }
        if (perm === NotificationPermissionState.GRANTED) {
          setIsEnabled(true);
          return NotificationToggleOutcome.GRANTED;
        }
        setIsEnabled(false);
        return NotificationToggleOutcome.DISMISSED;
      }

      setIsEnabled(true);
      return NotificationToggleOutcome.ENABLED_WITHOUT_BROWSER_API;
    }, [isEnabled]);

  const sendTestPush =
    useCallback(async (): Promise<SendTestNotificationOutcome> => {
      setTesting(true);
      let pushWarning: string | undefined;
      let currentSub = user?.notificationSettings?.pushSubscription;

      if (
        permissionState === NotificationPermissionState.GRANTED &&
        !currentSub
      ) {
        const subRes = await subscribeToWebPush();
        if (subRes.ok && subRes.subscription) {
          currentSub = subRes.subscription;
        } else if (!subRes.ok && subRes.error) {
          pushWarning = subRes.error;
        }
      }

      const res = await notificationsApi.sendTestNotification({
        city,
        time: reminderTime,
        subscription: currentSub,
      });

      setTesting(false);

      if (!res.ok) {
        return { ok: false, pushWarning, error: res.error.message };
      }

      const { notification, webPushSent } = res.data;
      if (permissionState === NotificationPermissionState.GRANTED) {
        if (!webPushSent) {
          await showBrowserNotification(notification.title, {
            body: notification.body,
            icon: notification.icon,
            badge: notification.badge,
            tag: notification.tag,
          });
        }
        return { ok: true, dispatchedToBrowser: true, pushWarning };
      }

      return { ok: true, dispatchedToBrowser: false, pushWarning };
    }, [user?.notificationSettings?.pushSubscription, permissionState, city, reminderTime]);

  const saveSettings =
    useCallback(async (): Promise<SaveNotificationSettingsOutcome> => {
      setSaving(true);
      let pushWarning: string | undefined;
      let currentSub = user?.notificationSettings?.pushSubscription;

      if (isEnabled && permissionState === NotificationPermissionState.GRANTED) {
        const subRes = await subscribeToWebPush();
        if (subRes.ok && subRes.subscription) {
          currentSub = subRes.subscription;
        } else if (!subRes.ok && subRes.error) {
          pushWarning = subRes.error;
        }
      } else if (!isEnabled) {
        await unsubscribeFromWebPush();
        currentSub = undefined;
      }

      const res = await savePreferences({
        enabled: isEnabled,
        time: isEnabled ? reminderTime : undefined,
        frequency: isEnabled ? frequency : undefined,
        timezone: clientTimezone,
        pushSubscription: currentSub,
        browserPermission: permissionState,
      });

      setSaving(false);

      if (!res.ok) {
        return { ok: false, pushWarning, error: res.error };
      }

      return { ok: true, pushWarning };
    }, [
      user?.notificationSettings?.pushSubscription,
      isEnabled,
      permissionState,
      savePreferences,
      reminderTime,
      frequency,
      clientTimezone,
    ]);

  return {
    isEnabled,
    reminderTime,
    setReminderTime,
    selectedNotificationTime,
    frequency,
    setFrequency,
    testing,
    saving,
    permissionState,
    toggleNotifications,
    sendTestPush,
    saveSettings,
  };
}
