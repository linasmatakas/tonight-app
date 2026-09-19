import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCircle2, AlertCircle, Send, Smartphone, Lock, Clock } from 'lucide-react';
import { useModal, useFilters, useAuth } from '../../../hooks';
import {
  NotificationFrequency,
  NotificationFrequencyEnum,
  NotificationPermissionState,
  NotificationPermissionStateEnum,
  NotificationTimeEnum,
  ModalType,
  AuthPromptReason,
} from '../../../types';
import { notificationsApi } from '../../../services/api';
import {
  requestBrowserNotificationPermission,
  showBrowserNotification,
  getNotificationPermission,
  supportsNotification,
} from '../../../services/browserNotificationService';
import { subscribeToWebPush, unsubscribeFromWebPush } from '../../../services/browserPushService';
import { Modal, Button, Label, SelectableItem } from '../../ui';
import {
  buildEveningReminderBody,
  formatReminderTime,
  NOTIFICATION_TITLE_EVENING,
} from '../../../utils/notificationMessage';

export const NotificationModal: React.FC = () => {
  const { activeModal, closeModal, triggerToast, openModal } = useModal();
  const { selectedCity } = useFilters();
  const isNotificationModalOpen = activeModal?.type === ModalType.NOTIFICATION;
  const { user, updateNotifications } = useAuth();
  const isGuest = user?.isGuest ?? true;

  const isEnabledOnAccount = !isGuest && (user?.notificationsEnabled ?? false);
  const [isEnabled, setIsEnabled] = useState<boolean>(isEnabledOnAccount);
  const [reminderTime, setReminderTime] = useState<string>(
    user?.notificationSettings?.time || NotificationTimeEnum.KICKOFF_1800
  );
  const [frequency, setFrequency] = useState<NotificationFrequency>(
    user?.notificationSettings?.frequency || NotificationFrequencyEnum.DAILY
  );
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermissionState>(() => getNotificationPermission());
  const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  // Format the time for display (e.g. "6:00 PM" or "8:30 PM") using shared formatter
  const formattedReminderTime = formatReminderTime(reminderTime);

  // Only re-synchronize local modal state when the modal transitions from closed to open
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isNotificationModalOpen && !wasOpenRef.current) {
      setIsEnabled(!isGuest && (user?.notificationsEnabled ?? false));
      setReminderTime(user?.notificationSettings?.time || NotificationTimeEnum.KICKOFF_1800);
      setFrequency(user?.notificationSettings?.frequency || NotificationFrequencyEnum.DAILY);
      setPermissionState(getNotificationPermission());
    }
    wasOpenRef.current = isNotificationModalOpen;
  }, [isNotificationModalOpen, isGuest, user?.notificationsEnabled, user?.notificationSettings]);

  const handleToggleNotifications = async () => {
    if (isGuest) {
      closeModal();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Account Required', 'Please sign in or register to enable evening push reminders.', 'info');
      return;
    }

    if (isEnabled) {
      setIsEnabled(false);
      return;
    }

    // Toggling ON: request browser notification permission if supported
    if (supportsNotification()) {
      const res = await requestBrowserNotificationPermission();
      const perm = res.permission ?? getNotificationPermission();
      setPermissionState(perm);

      if (perm === NotificationPermissionStateEnum.DENIED) {
        // Notifications are blocked by browser: do not turn on, keep button in Turn On state
        setIsEnabled(false);
        triggerToast(
          'Notifications Blocked',
          'Notifications are blocked in your browser settings. Please allow notifications for this site to turn on reminders.',
          'warning'
        );
        return;
      }

      if (perm === NotificationPermissionStateEnum.GRANTED) {
        setIsEnabled(true);
        triggerToast('Browser alerts allowed', 'Evening reminders will alert on this device.', 'success');
        return;
      }

      // Default or dismissed
      setIsEnabled(false);
      triggerToast('Permission Required', 'Notification permission was not granted.', 'info');
      return;
    }

    setIsEnabled(true);
  };

  const handleSendTestPush = async () => {
    if (isGuest) {
      triggerToast('Account Required', 'Please sign in to test evening notifications.', 'info');
      return;
    }

    setTesting(true);
    let currentSub = user?.notificationSettings?.pushSubscription;
    if (permissionState === NotificationPermissionStateEnum.GRANTED && !currentSub) {
      const subRes = await subscribeToWebPush();
      if (subRes.ok && subRes.subscription) {
        currentSub = subRes.subscription;
      } else if (!subRes.ok && subRes.error) {
        triggerToast('Push Registration Notice', subRes.error, 'warning');
      }
    }

    const res = await notificationsApi.sendTestNotification({
      city: selectedCity.city,
      time: reminderTime,
      subscription: currentSub,
    });

    if (res.ok) {
      const { notification, webPushSent } = res.data;
      if (permissionState === NotificationPermissionStateEnum.GRANTED) {
        if (!webPushSent) {
          await showBrowserNotification(notification.title, {
            body: notification.body,
            icon: notification.icon,
            badge: notification.badge,
            tag: notification.tag,
          });
        }
        triggerToast('Test sent', 'Notification dispatched to your browser.', 'success');
      } else {
        triggerToast('Test sent', 'Notification processed on server. Allow browser notifications to see desktop alerts.', 'info');
      }
    } else {
      triggerToast('Notification test failed', res.error.message, 'error');
    }
    setTesting(false);
  };

  const handleSaveSettings = async () => {
    if (isGuest) {
      closeModal();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Account Required', 'Please sign in or register to save notification preferences.', 'info');
      return;
    }

    setSaving(true);
    let currentSub = user?.notificationSettings?.pushSubscription;
    if (isEnabled && permissionState === NotificationPermissionStateEnum.GRANTED) {
      const subRes = await subscribeToWebPush();
      if (subRes.ok && subRes.subscription) {
        currentSub = subRes.subscription;
      } else if (!subRes.ok && subRes.error) {
        triggerToast('Push Registration Notice', subRes.error, 'warning');
      }
    } else if (!isEnabled) {
      await unsubscribeFromWebPush();
      currentSub = undefined;
    }

    const res = await updateNotifications({
      enabled: isEnabled,
      time: isEnabled ? reminderTime : undefined,
      frequency: isEnabled ? frequency : undefined,
      timezone: clientTimezone,
      pushSubscription: currentSub,
      browserPermission: permissionState,
    });
    setSaving(false);

    if (res.success) {
      const freqLabel = frequency === NotificationFrequencyEnum.DAILY ? 'Every evening' : 'Weekends only';
      triggerToast(
        'Preferences saved',
        isEnabled
          ? `Evening reminders set for ${formattedReminderTime} (${freqLabel}).`
          : 'Evening reminders disabled on your profile.',
        'success'
      );
      closeModal();
    } else {
      triggerToast('Failed to save settings', res.error || 'Please check your connection and try again.', 'error');
    }
  };

  return (
    <Modal
      isOpen={isNotificationModalOpen}
      onClose={closeModal}
      maxWidth="md"
      showScrollHint={true}
      icon={<Bell className="h-4 w-4" />}
      title="Evening Push Reminders"
      subtitle={`Never miss an evening move. Get a gentle reminder to add your plans or see what's trending in ${selectedCity.displayName}.`}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="xs"
            disabled={testing || saving || isGuest || !isEnabled}
            isLoading={testing}
            onClick={handleSendTestPush}
            leftIcon={<Send className="h-3 w-3" />}
            className="text-violet-400 hover:text-violet-300 hover:bg-violet-950/30 disabled:opacity-40 disabled:pointer-events-none"
          >
            {testing ? 'Sending test...' : 'Send test notification'}
          </Button>

          {isGuest ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                closeModal();
                openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
              }}
            >
              Sign In to Enable
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={saving}
              isLoading={saving}
              onClick={handleSaveSettings}
            >
              Save Preferences
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Account Requirement Banner for Guests vs Live Status Pill for Members */}
        {isGuest ? (
          <div className="flex items-center justify-between gap-4 sm:gap-6 rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-950/40 via-zinc-900 to-indigo-950/30 p-3.5 sm:p-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Lock className="h-4 w-4 text-violet-400 shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-zinc-200 block">Account Required</span>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-normal">
                  Push notifications are stored on the server. Sign in or register to set up evening reminders.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="xs"
              onClick={() => {
                closeModal();
                openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
              }}
              className="shrink-0 whitespace-nowrap px-3.5 py-1.5"
            >
              Sign In
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4 sm:gap-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 sm:p-4">
            <div className="flex items-center gap-3 text-xs min-w-0 flex-1">
              {isEnabled ? (
                permissionState === NotificationPermissionStateEnum.GRANTED ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
                )
              ) : (
                <Bell className="h-4 w-4 text-zinc-500 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-zinc-200 block">
                  {isEnabled
                    ? permissionState === NotificationPermissionStateEnum.GRANTED
                      ? 'Push Reminders: Active'
                      : 'Push Reminders: Enabled on Account'
                    : 'Push Reminders: Disabled'}
                </span>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-normal">
                  {isEnabled
                    ? permissionState === NotificationPermissionStateEnum.GRANTED
                      ? 'System browser alerts will trigger at your chosen check-in time.'
                      : `Reminders scheduled on server. (Browser permission: ${permissionState})`
                    : 'Turn on to get reminders when tonight\'s activities go live.'}
                </p>
              </div>
            </div>
            <Button
              variant={isEnabled ? 'secondary' : 'primary'}
              size="xs"
              onClick={handleToggleNotifications}
              className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 ${
                isEnabled ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/20' : ''
              }`}
            >
              {isEnabled ? 'Turn Off' : 'Turn On'}
            </Button>
          </div>
        )}

        {/* Configuration fields - disabled and inactive when notifications are turned off or guest */}
        <div className={`space-y-4 transition-opacity duration-200 ${isGuest || !isEnabled ? 'opacity-40 pointer-events-none select-none' : ''}`}>
          {/* Preferred Reminder Time */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label variant="uppercase-muted">Preferred Evening Check-in Time</Label>
              <span className="text-xs text-violet-400 font-mono font-medium">{formattedReminderTime}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <SelectableItem
                variant="card"
                isSelected={reminderTime === NotificationTimeEnum.KICKOFF_1800}
                onClick={() => setReminderTime(NotificationTimeEnum.KICKOFF_1800)}
                icon="🌆"
                label="6:00 PM"
                sublabel="Kickoff"
              />
              <SelectableItem
                variant="card"
                isSelected={reminderTime === NotificationTimeEnum.PRIME_2000}
                onClick={() => setReminderTime(NotificationTimeEnum.PRIME_2000)}
                icon="🌙"
                label="8:00 PM"
                sublabel="Prime Vibe"
              />
              <SelectableItem
                variant="card"
                isSelected={reminderTime === NotificationTimeEnum.LATE_2200}
                onClick={() => setReminderTime(NotificationTimeEnum.LATE_2200)}
                icon="🚀"
                label="10:00 PM"
                sublabel="Late Night"
              />
            </div>

            {/* Custom Time Selector */}
            <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-zinc-400">
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                <span>Or specify custom time:</span>
              </div>
              <input
                type="time"
                id="notification-reminder-custom-time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-mono text-zinc-200 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Frequency */}
          <div className="space-y-2">
            <Label variant="uppercase-muted">Frequency</Label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <SelectableItem
                variant="tile"
                isSelected={frequency === NotificationFrequencyEnum.DAILY}
                onClick={() => setFrequency(NotificationFrequencyEnum.DAILY)}
                label="Every Evening"
                sublabel="7 days a week"
              />
              <SelectableItem
                variant="tile"
                isSelected={frequency === NotificationFrequencyEnum.WEEKENDS}
                onClick={() => setFrequency(NotificationFrequencyEnum.WEEKENDS)}
                label="Fri & Sat Nights Only"
                sublabel="Weekend moves only"
              />
            </div>
          </div>

          {/* Realistic Native Notification Preview */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-violet-400" />
                <span className="font-medium text-zinc-300">Notification Preview</span>
              </div>
              <span className="text-[10px] text-zinc-500">Lock Screen & Banner</span>
            </div>

            <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/90 p-3 shadow-lg shadow-black/40 backdrop-blur-sm">
              {/* Header: App Icon, Name, and Timestamp */}
              <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-zinc-800/50 mb-2">
                <div className="flex items-center gap-1.5">
                  <div className="h-4 w-4 rounded-md bg-violet-600/30 border border-violet-500/40 flex items-center justify-center text-[10px] text-violet-300 font-bold">
                    🌙
                  </div>
                  <span className="font-semibold text-zinc-200 text-xs">Tonight</span>
                  <span className="text-[10px] text-zinc-500">•</span>
                  <span className="text-[10px] text-zinc-400">tonight.app</span>
                </div>
                <span className="text-[10px] font-mono text-zinc-500">{formattedReminderTime}</span>
              </div>

              {/* Notification Title & Body */}
              <div>
                <div className="text-xs font-semibold text-zinc-100">
                  {NOTIFICATION_TITLE_EVENING}
                </div>
                <p className="mt-1 text-xs text-zinc-300/90 leading-relaxed">
                  {buildEveningReminderBody({ time: reminderTime, city: selectedCity.city })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
