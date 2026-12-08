import { getStore } from '../db';
import { NotificationFrequency } from '#shared/types';
import { sendWebPushNotification } from './webPushService';
import { buildEveningReminderNotification } from '#shared/utils/notificationMessage';

export interface DispatchRecord {
  userId: number;
  userEmail: string;
  dispatchedAt: string;
  targetTime: string;
  userTimezone: string;
  city: string;
  title: string;
  body: string;
}

export interface SchedulerStatus {
  isRunning: boolean;
  serverTimeUtc: string;
  lastCheckTime?: string;
  activeSubscribersCount: number;
  recentDispatches: DispatchRecord[];
}

const recentDispatches: DispatchRecord[] = [];
let schedulerTimer: NodeJS.Timeout | undefined;
let isRunning = false;
let lastCheckTime: string | undefined;

/**
 * Checks all users to see if their scheduled check-in time matches their local timezone time right now.
 * Supports custom times (e.g. 19:45, 20:00, 21:30) and timezone-aware daily or weekend frequencies.
 */
export async function checkScheduledNotifications(referenceDate: Date = new Date()): Promise<DispatchRecord[]> {
  lastCheckTime = referenceDate.toISOString();
  const dispatched: DispatchRecord[] = [];
  const store = getStore();
  const users = await store.listUsers();

  for (const user of users) {
    if (!user.notificationsEnabled || !user.notificationSettings) {
      continue;
    }
    const settings = user.notificationSettings;
    if (!settings.time) {
      continue;
    }

    const tz = settings.timezone || 'UTC';

    let localTimeStr: string;
    let localDateStr: string;
    let weekdayStr: string;

    try {
      // 24-hour HH:mm in user's specific timezone
      localTimeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(referenceDate);

      // YYYY-MM-DD date in user's specific timezone
      localDateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(referenceDate);

      // Weekday in user's specific timezone
      weekdayStr = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        weekday: 'short',
      }).format(referenceDate);
    } catch {
      // Fallback if timezone is invalid
      localTimeStr = referenceDate.toISOString().substring(11, 16);
      localDateStr = referenceDate.toISOString().substring(0, 10);
      weekdayStr = 'Mon';
    }

    // Check frequency requirement
    if (settings.frequency === NotificationFrequency.WEEKENDS) {
      // Weekends only: Friday and Saturday evening moves
      if (weekdayStr !== 'Fri' && weekdayStr !== 'Sat') {
        continue;
      }
    }

    // Check time match: user's custom time (e.g. "20:00") must match their current local time
    if (localTimeStr !== settings.time) {
      continue;
    }

    // Deduplication check: only dispatch once per scheduled date-time slot
    const currentSlot = `${localDateStr}_${settings.time}`;
    if (settings.lastNotifiedSlot === currentSlot) {
      continue;
    }

    // Record notification dispatch
    const updatedSettings = {
      ...settings,
      lastNotifiedDate: localDateStr,
      lastNotifiedSlot: currentSlot,
    };
    await store.updateUserNotifications(user.id, true, updatedSettings);

    const userCity = user.city || 'your city';
    const notification = buildEveningReminderNotification({
      time: settings.time,
      city: userCity,
      tag: `tonight-reminder-${currentSlot}`,
    });

    const record: DispatchRecord = {
      userId: user.id,
      userEmail: user.email,
      dispatchedAt: referenceDate.toISOString(),
      targetTime: settings.time,
      userTimezone: tz,
      city: userCity,
      title: notification.title,
      body: notification.body,
    };

    dispatched.push(record);
    recentDispatches.unshift(record);
    if (recentDispatches.length > 50) {
      recentDispatches.pop();
    }

    // Trigger Web Push delivery if browser push subscription is registered
    if (settings.pushSubscription) {
      const sub = settings.pushSubscription;
      sendWebPushNotification(sub, {
        title: record.title,
        body: record.body,
        tag: `tonight-reminder-${currentSlot}`,
        data: { url: '/', slot: currentSlot },
      })
        .then((result) => {
          if (result.shouldUnsubscribe) {
            void store.updateUserNotifications(user.id, true, {
              ...updatedSettings,
              pushSubscription: undefined,
            });
          }
        })
        .catch((err) => {
          console.error(`Web push error for user ${user.id}:`, err);
        });
    }
  }

  return dispatched;
}

/**
 * Returns diagnostic metadata about the background notification scheduler.
 */
export async function getSchedulerStatus(): Promise<SchedulerStatus> {
  const users = await getStore().listUsers();
  const activeSubscribersCount = users.filter((u) => u.notificationsEnabled && Boolean(u.notificationSettings)).length;

  return {
    isRunning,
    serverTimeUtc: new Date().toISOString(),
    lastCheckTime,
    activeSubscribersCount,
    recentDispatches: recentDispatches.slice(0, 20),
  };
}

/**
 * Starts the background minute-by-minute notification scheduler.
 */
export function startNotificationScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }

  isRunning = true;
  // Check immediately on startup
  void checkScheduledNotifications().catch((err) => {
    console.error('Error during initial notification schedule check:', err);
  });

  // Run check every 60 seconds
  schedulerTimer = setInterval(() => {
    void checkScheduledNotifications().catch((err) => {
      console.error('Error during scheduled notification check:', err);
    });
  }, 60_000);
}

/**
 * Stops the background scheduler (used in testing or teardown).
 */
export function stopNotificationScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = undefined;
  }
  isRunning = false;
}
