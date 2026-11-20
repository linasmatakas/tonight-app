import { useState, useCallback, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  NotificationFrequency,
  NotificationPermissionState,
  NotificationTime,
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
  onUserUpdated: (user: User) => void;
}

export function useNotificationSettings({
  user,
  city,
  onUserUpdated,
}: UseNotificationSettingsParams) {
  const isGuest = !user;
  const accountEnabled = !isGuest && (user?.notificationsEnabled ?? false);
  const accountTime =
    user?.notificationSettings?.time || NotificationTime.KICKOFF_1800;
  const accountFrequency =
    user?.notificationSettings?.frequency || NotificationFrequency.DAILY;

  const [isEnabled, setIsEnabled] = useState<boolean>(accountEnabled);
  const [reminderTime, setReminderTime] = useState<string>(accountTime);
  const [frequency, setFrequency] =
    useState<NotificationFrequency>(accountFrequency);
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>(() => getNotificationPermission());

  // Sync local form state when user hydrates asynchronously or switches accounts
  useEffect(() => {
    setIsEnabled(accountEnabled);
    setReminderTime(accountTime);
    setFrequency(accountFrequency);
  }, [user?.id, accountEnabled, accountTime, accountFrequency]);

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

  const sendTestMutation = useMutation({
    mutationFn: async (): Promise<SendTestNotificationOutcome> => {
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
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (): Promise<SaveNotificationSettingsOutcome> => {
      if (!user) {
        return { ok: false, error: 'Authentication required' };
      }

      let pushWarning: string | undefined;
      let currentSub = user.notificationSettings?.pushSubscription;

      if (
        isEnabled &&
        permissionState === NotificationPermissionState.GRANTED
      ) {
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

      const res = await notificationsApi.updatePreferences({
        enabled: isEnabled,
        time: isEnabled ? reminderTime : undefined,
        frequency: isEnabled ? frequency : undefined,
        timezone: clientTimezone,
        pushSubscription: currentSub,
        browserPermission: permissionState,
      });

      if (!res.ok) {
        return { ok: false, pushWarning, error: res.error.message };
      }

      onUserUpdated(res.data.user);
      return { ok: true, pushWarning };
    },
  });

  const { mutateAsync: runSendTest } = sendTestMutation;
  const { mutateAsync: runSave } = saveMutation;

  const sendTestPush = useCallback(
    (): Promise<SendTestNotificationOutcome> => runSendTest(),
    [runSendTest]
  );

  const saveSettings = useCallback(
    (): Promise<SaveNotificationSettingsOutcome> => runSave(),
    [runSave]
  );

  return {
    isEnabled,
    reminderTime,
    setReminderTime,
    selectedNotificationTime,
    frequency,
    setFrequency,
    testing: sendTestMutation.isPending,
    saving: saveMutation.isPending,
    permissionState,
    toggleNotifications,
    sendTestPush,
    saveSettings,
  };
}
