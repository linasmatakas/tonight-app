/**
 * Shared notification message builder and formatter for both Frontend and Backend.
 * Standardizes reminder copy, timing display, and push payload structure.
 */

import { NotificationMessageParams, GeneratedNotificationPayload, NotificationTimeEnum } from '../types';

export const NOTIFICATION_TITLE_EVENING = "What's the move tonight? 🌙";
export const DEFAULT_OPEN_SLOTS_COUNT = 3;

/**
 * Converts a 24-hour time string ("18:00", "20:30") or ISO string to a friendly 12-hour format ("6:00 PM", "8:30 PM").
 * If the input already contains AM/PM, it is returned trimmed.
 */
export const formatReminderTime = (timeStr?: string): string => {
  if (!timeStr) {
    return '6:00 PM';
  }

  const trimmed = timeStr.trim();
  if (trimmed.toUpperCase().includes('AM') || trimmed.toUpperCase().includes('PM')) {
    return trimmed;
  }

  const parts = trimmed.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10);
    const m = parts[1].padStart(2, '0');
    if (!isNaN(h)) {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:${m} ${ampm}`;
    }
  }

  return trimmed;
};

/**
 * Generates the unified real body text for an evening reminder.
 * Example: "It's 8:00 PM in London. 3 evening activity slots are open for tonight!"
 */
export const buildEveningReminderBody = (params?: NotificationMessageParams): string => {
  const displayTime = formatReminderTime(params?.time || NotificationTimeEnum.KICKOFF_1800);
  const cityName = params?.city?.trim() || 'your city';
  const slots = params?.slotsCount ?? DEFAULT_OPEN_SLOTS_COUNT;

  return `It's ${displayTime} in ${cityName}. ${slots} evening activity slots are open for tonight!`;
};

/**
 * Builds the complete notification payload contract for Web Push or browser alerts.
 * Ensures consistent title, body, icon, badge, tag, and payload across client and server.
 */
export const buildEveningReminderNotification = (params?: NotificationMessageParams): GeneratedNotificationPayload => {
  const title = NOTIFICATION_TITLE_EVENING;
  const body = buildEveningReminderBody(params);
  const tag = params?.tag || 'tonight-reminder';

  return {
    title,
    body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag,
    data: {
      url: '/',
      city: params?.city,
    },
    timestamp: Date.now(),
  };
};
