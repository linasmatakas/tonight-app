import { useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { useModal } from './useModal';
import { showBrowserNotification, getNotificationPermission } from '../utils/browserNotifications';
import { NotificationFrequency } from '../types';
import { buildEveningReminderNotification } from '../utils/notificationMessage';

/**
 * Ensures scheduled evening reminders are reliably triggered.
 * Follows the Signal-over-Noise architectural invariant:
 * - When browser notification permission is granted, triggers exactly ONE native notification.
 * - When browser notification permission is denied/unsupported, falls back to an in-app toast.
 * - Never spawns both a browser notification and an in-app toast at the same time.
 */
export const useNotificationScheduler = () => {
  const { user } = useAuth();
  const { triggerToast } = useModal();
  const lastTriggeredSlotRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!user || !user.notificationSettings?.enabled) {
      return;
    }

    const settings = user.notificationSettings;
    const userTimezone = settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    const checkSchedule = async () => {
      const now = new Date();

      // Format time in user's timezone as HH:mm
      const currentHHmm = new Intl.DateTimeFormat('en-GB', {
        timeZone: userTimezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);

      // Format date in user's timezone as YYYY-MM-DD
      const currentDateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: userTimezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now);

      const targetSlot = `${currentDateStr}_${settings.time}`;

      // Check frequency filter
      if (settings.frequency === NotificationFrequency.WEEKENDS) {
        const dayOfWeekStr = new Intl.DateTimeFormat('en-US', {
          timeZone: userTimezone,
          weekday: 'short',
        }).format(now);
        const isWeekend = ['Fri', 'Sat', 'Sun'].includes(dayOfWeekStr);
        if (!isWeekend) {
          return;
        }
      }

      // If current minute matches user's reminder time and has not already triggered in this slot
      if (currentHHmm === settings.time && lastTriggeredSlotRef.current !== targetSlot) {
        lastTriggeredSlotRef.current = targetSlot;

        // If Web Push is actively subscribed, the background server worker dispatches the OS alert
        if (settings.pushSubscription?.endpoint) {
          return;
        }

        const notification = buildEveningReminderNotification({
          time: settings.time,
          city: user.city || 'your city',
          tag: `tonight-reminder-${targetSlot}`,
        });

        const permission = getNotificationPermission();
        if (permission === 'granted') {
          // Native browser notification is primary path - no duplicate toast
          await showBrowserNotification(notification.title, {
            body: notification.body,
            icon: notification.icon,
            badge: notification.badge,
            tag: notification.tag,
          });
        } else {
          // In-app toast is used strictly as a fallback when native notifications are not available
          triggerToast(notification.title, notification.body, 'info');
        }
      }
    };

    // Run check immediately on mount/settings change, then every 10 seconds
    checkSchedule();
    const intervalId = setInterval(checkSchedule, 10_000);

    return () => {
      clearInterval(intervalId);
    };
  }, [user, triggerToast]);
};

