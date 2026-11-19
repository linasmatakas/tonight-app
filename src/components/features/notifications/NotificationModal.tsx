import React, { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle, Send, Smartphone, Lock, Clock } from 'lucide-react';
import { useModal, useToast, useFilters, useAuth } from '#shared/hooks';
import {
  NotificationFrequency,
  NotificationPermissionState,
  NotificationTime,
  ModalType,
  AuthPromptReason,
  NotificationModalPayload,
  BaseModalProps,
  ToastVariant,
  TOAST_TIMING,
  SelectableItemVariant,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
  CardVariant,
} from '#shared/types';
import { notificationsApi } from '#shared/services/api';
import {
  requestBrowserNotificationPermission,
  showBrowserNotification,
  getNotificationPermission,
  supportsNotification,
} from '#shared/services/browserNotificationService';
import { subscribeToWebPush, unsubscribeFromWebPush } from '#shared/services/browserPushService';
import { Modal, Button, Card, Divider, Icon, SelectableGroup, InputField, Stack, Row } from '#shared/ui';
import {
  IconSize,
  IconTone,
} from '#shared/types';
import { cn } from '#shared/utils/classNames';
import {
  buildEveningReminderBody,
  formatReminderTime,
  NOTIFICATION_TITLE_EVENING,
} from '#shared/utils/notificationMessage';

export type NotificationModalProps = BaseModalProps<NotificationModalPayload>;

export function NotificationModal({
  isOpen,
  onClose,
  onExitComplete,
}: NotificationModalProps) {
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { selectedCity } = useFilters();
  const { user, updateNotifications } = useAuth();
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
  const [permissionState, setPermissionState] = useState<NotificationPermissionState>(() => getNotificationPermission());
  const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  // Format the time for display (e.g. "6:00 PM" or "8:30 PM") using shared formatter
  const formattedReminderTime = formatReminderTime(reminderTime);

  const selectedNotificationTime: NotificationTime | undefined =
    reminderTime === NotificationTime.KICKOFF_1800 ||
    reminderTime === NotificationTime.PRIME_2000 ||
    reminderTime === NotificationTime.LATE_2200
      ? reminderTime
      : undefined;

  const actionToggleNotifications = async () => {
    if (isGuest) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast(
        'Account Required',
        'Please sign in or register to enable evening push reminders.',
        ToastVariant.INFO
      );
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

      if (perm === NotificationPermissionState.DENIED) {
        // Notifications are blocked by browser: do not turn on, keep button in Turn On state
        setIsEnabled(false);
        triggerToast(
          'Notifications Blocked',
          'Notifications are blocked in your browser settings. Please allow notifications for this site to turn on reminders.',
          ToastVariant.WARNING,
          { duration: TOAST_TIMING.PERSISTENT_NOTICE }
        );
        return;
      }

      if (perm === NotificationPermissionState.GRANTED) {
        setIsEnabled(true);
        triggerToast('Browser alerts allowed', 'Evening reminders will alert on this device.', ToastVariant.SUCCESS);
        return;
      }

      // Default or dismissed
      setIsEnabled(false);
      triggerToast('Permission Required', 'Notification permission was not granted.', ToastVariant.INFO);
      return;
    }

    setIsEnabled(true);
  };

  const actionSendTestPush = async () => {
    if (isGuest) {
      triggerToast('Account Required', 'Please sign in to test evening notifications.', ToastVariant.INFO);
      return;
    }

    setTesting(true);
    let currentSub = user?.notificationSettings?.pushSubscription;
    if (permissionState === NotificationPermissionState.GRANTED && !currentSub) {
      const subRes = await subscribeToWebPush();
      if (subRes.ok && subRes.subscription) {
        currentSub = subRes.subscription;
      } else if (!subRes.ok && subRes.error) {
        triggerToast('Push Registration Notice', subRes.error, ToastVariant.WARNING);
      }
    }

    const res = await notificationsApi.sendTestNotification({
      city: selectedCity.city,
      time: reminderTime,
      subscription: currentSub,
    });

    if (res.ok) {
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
        triggerToast('Test sent', 'Notification dispatched to your browser.', ToastVariant.SUCCESS);
      } else {
        triggerToast(
          'Test sent',
          'Notification processed on server. Allow browser notifications to see desktop alerts.',
          ToastVariant.INFO
        );
      }
    } else {
      triggerToast('Notification test failed', res.error.message, ToastVariant.ERROR);
    }
    setTesting(false);
  };

  const actionSaveSettings = async () => {
    if (isGuest) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Account Required', 'Please sign in or register to save notification preferences.', ToastVariant.INFO);
      return;
    }

    setSaving(true);
    let currentSub = user?.notificationSettings?.pushSubscription;
    if (isEnabled && permissionState === NotificationPermissionState.GRANTED) {
      const subRes = await subscribeToWebPush();
      if (subRes.ok && subRes.subscription) {
        currentSub = subRes.subscription;
      } else if (!subRes.ok && subRes.error) {
        triggerToast('Push Registration Notice', subRes.error, ToastVariant.WARNING);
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
      const freqLabel = frequency === NotificationFrequency.DAILY ? 'Every evening' : 'Weekends only';
      triggerToast(
        'Preferences saved',
        isEnabled
          ? `Evening reminders set for ${formattedReminderTime} (${freqLabel}).`
          : 'Evening reminders disabled on your profile.',
        ToastVariant.SUCCESS
      );
      onClose();
    } else {
      triggerToast(
        'Failed to save settings',
        res.error || 'Please check your connection and try again.',
        ToastVariant.ERROR
      );
    }
  };

  const actionSignInToEnable = () => {
    onClose();
    openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
  };

  const actionSelectReminderTime = (time: NotificationTime) => {
    setReminderTime(time);
  };

  const actionChangeCustomTime = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReminderTime(e.target.value);
  };

  const actionSelectFrequency = (freq: NotificationFrequency) => {
    setFrequency(freq);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.MD}
      icon={<Icon icon={Bell} size={IconSize.MD} />}
      title="Evening Push Reminders"
      subtitle={`Never miss an evening move. Get a gentle reminder to add your plans or see what's trending in ${selectedCity.displayName}.`}
      footer={
        <Row between fullWidth>
          <Button
            variant={ButtonVariant.ACCENT_GHOST}
            size={ButtonSize.XS}
            disabled={testing || saving || isGuest || !isEnabled}
            isLoading={testing}
            onClick={actionSendTestPush}
            leftIcon={<Icon icon={Send} size={IconSize.XS} />}
          >
            {testing ? 'Sending test...' : 'Send test notification'}
          </Button>

          {isGuest ? (
            <Button
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              onClick={actionSignInToEnable}
            >
              Sign In to Enable
            </Button>
          ) : (
            <Button
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={saving}
              isLoading={saving}
              onClick={actionSaveSettings}
            >
              Save Preferences
            </Button>
          )}
        </Row>
      }
    >
      <Stack lg>
        {/* Account Requirement Banner for Guests vs Live Status Pill for Members */}
        {isGuest ? (
          <Card variant={CardVariant.ACCENT} compact>
            <Row between lg>
              <Row md className="min-w-0 flex-1">
                <Icon icon={Lock} size={IconSize.MD} tone={IconTone.ACCENT} />
                <Stack none className="min-w-0 flex-1">
                  <span className="text-body-strong">Account Required</span>
                  <p className="text-caption leading-normal">
                    Push notifications are stored on the server. Sign in or register to set up evening reminders.
                  </p>
                </Stack>
              </Row>
              <Button
                variant={ButtonVariant.PRIMARY}
                size={ButtonSize.SM}
                onClick={actionSignInToEnable}
                className="shrink-0 whitespace-nowrap"
              >
                Sign In
              </Button>
            </Row>
          </Card>
        ) : (
          <Card compact>
            <Row between lg>
              <Row md className="min-w-0 flex-1">
                {isEnabled ? (
                  permissionState === NotificationPermissionState.GRANTED ? (
                    <Icon icon={CheckCircle2} size={IconSize.MD} tone={IconTone.SUCCESS} />
                  ) : (
                    <Icon icon={AlertCircle} size={IconSize.MD} tone={IconTone.WARNING} />
                  )
                ) : (
                  <Icon icon={Bell} size={IconSize.MD} tone={IconTone.MUTED} />
                )}
                <Stack none className="min-w-0 flex-1">
                  <span className="text-body-strong">
                    {isEnabled
                      ? permissionState === NotificationPermissionState.GRANTED
                        ? 'Push Reminders: Active'
                        : 'Push Reminders: Enabled on Account'
                      : 'Push Reminders: Disabled'}
                  </span>
                  <p className="text-caption leading-normal">
                    {isEnabled
                      ? permissionState === NotificationPermissionState.GRANTED
                        ? 'System browser alerts will trigger at your chosen check-in time.'
                        : `Reminders scheduled on server. (Browser permission: ${permissionState})`
                      : 'Turn on to get reminders when tonight\'s activities go live.'}
                  </p>
                </Stack>
              </Row>
              <Button
                variant={isEnabled ? ButtonVariant.DANGER : ButtonVariant.PRIMARY}
                size={ButtonSize.SM}
                onClick={actionToggleNotifications}
                className="shrink-0 whitespace-nowrap"
              >
                {isEnabled ? 'Turn Off' : 'Turn On'}
              </Button>
            </Row>
          </Card>
        )}

        {/* Configuration fields - disabled and inactive when notifications are turned off or guest */}
        <Stack
          lg
          className={cn(
            'transition-opacity duration-panel ease-decelerate',
            (isGuest || !isEnabled) && 'opacity-40 pointer-events-none select-none'
          )}
        >
          {/* Preferred Reminder Time */}
          <Stack sm>
            <SelectableGroup<NotificationTime>
              label="Preferred Evening Check-in Time"
              labelExtra={
                <span className="text-body-small text-accent-content font-mono font-medium">
                  {formattedReminderTime}
                </span>
              }
              variant={SelectableItemVariant.CARD}
              gridClassName="grid grid-cols-3 gap-2"
              options={[
                { value: NotificationTime.KICKOFF_1800, icon: '🌆', label: '6:00 PM', sublabel: 'Kickoff' },
                { value: NotificationTime.PRIME_2000, icon: '🌙', label: '8:00 PM', sublabel: 'Prime Vibe' },
                { value: NotificationTime.LATE_2200, icon: '🚀', label: '10:00 PM', sublabel: 'Late Night' },
              ]}
              value={selectedNotificationTime}
              onChange={actionSelectReminderTime}
            />

            {/* Custom Time Selector */}
            <Card compact>
              <Row between>
                <Row sm>
                  <Icon icon={Clock} size={IconSize.SM} tone={IconTone.MUTED} />
                  <span className="text-body-muted">Or specify custom time:</span>
                </Row>
                <InputField
                  type="time"
                  value={reminderTime}
                  onChange={actionChangeCustomTime}
                  aria-label="Custom reminder time"
                  compact
                  className="font-mono w-28 text-center"
                  wrapperClassName="shrink-0"
                />
              </Row>
            </Card>
          </Stack>

          {/* Frequency */}
          <SelectableGroup<NotificationFrequency>
            label="Frequency"
            variant={SelectableItemVariant.TILE}
            gridClassName="grid grid-cols-2 gap-2"
            options={[
              { value: NotificationFrequency.DAILY, label: 'Every Evening', sublabel: '7 days a week' },
              { value: NotificationFrequency.WEEKENDS, label: 'Fri & Sat Nights Only', sublabel: 'Weekend moves only' },
            ]}
            value={frequency}
            onChange={actionSelectFrequency}
          />

          {/* Realistic Native Notification Preview */}
          <Card compact>
            <Stack sm>
              <Row between>
                <Row xs>
                  <Icon icon={Smartphone} size={IconSize.SM} tone={IconTone.ACCENT} />
                  <span className="text-micro font-medium text-content-secondary">Notification Preview</span>
                </Row>
                <span className="text-caption">Lock Screen & Banner</span>
              </Row>

              <div className="rounded-control border border-line-default bg-surface-primary p-3 shadow-lg">
                <Stack sm>
                  {/* Header: App Icon, Name, and Timestamp */}
                  <Row between>
                    <Row xs>
                      <div className="h-4 w-4 rounded-compact bg-accent-surface border border-accent-line flex items-center justify-center text-micro text-accent-content font-bold">
                        🌙
                      </div>
                      <span className="text-body-strong">Tonight</span>
                      <span className="text-caption">•</span>
                      <span className="text-caption">tonight.app</span>
                    </Row>
                    <span className="text-caption font-mono">{formattedReminderTime}</span>
                  </Row>

                  <Divider decorative />

                  {/* Notification Title & Body */}
                  <Stack xs>
                    <div className="text-body-strong">
                      {NOTIFICATION_TITLE_EVENING}
                    </div>
                    <p className="text-body-small text-content-secondary leading-relaxed">
                      {buildEveningReminderBody({ time: reminderTime, city: selectedCity.city })}
                    </p>
                  </Stack>
                </Stack>
              </div>
            </Stack>
          </Card>
        </Stack>
      </Stack>
    </Modal>
  );
}
