import React from 'react';
import { Bell, CheckCircle2, AlertCircle, Send, Smartphone, Lock, Clock } from 'lucide-react';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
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
  IconSize,
  IconTone,
} from '#shared/types';
import { Modal, Button, Card, Divider, Icon, SelectableGroup, InputField, Stack, Row } from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import {
  buildEveningReminderBody,
  formatReminderTime,
  NOTIFICATION_TITLE_EVENING,
} from '#shared/utils/notificationMessage';
import { NotificationToggleOutcome, useNotificationSettings } from '../state/useNotificationSettings';

export type NotificationModalProps = BaseModalProps<NotificationModalPayload>;

export function NotificationModal({ isOpen, onClose, onExitComplete }: NotificationModalProps) {
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const user = useAuth((s) => s.user);
  const syncUser = useAuth((s) => s.syncUser);
  const isGuest = !user;

  const {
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
  } = useNotificationSettings({
    user,
    city: selectedCity.city,
    onUserUpdated: syncUser,
  });

  const formattedReminderTime = formatReminderTime(reminderTime);

  const actionToggleNotifications = async () => {
    if (isGuest) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast(
        'Account Required',
        'Please sign in or register to enable evening push reminders.',
        ToastVariant.INFO,
      );
      return;
    }

    const outcome = await toggleNotifications();
    if (outcome === NotificationToggleOutcome.DENIED) {
      triggerToast(
        'Notifications Blocked',
        'Notifications are blocked in your browser settings. Please allow notifications for this site to turn on reminders.',
        ToastVariant.WARNING,
        { duration: TOAST_TIMING.PERSISTENT_NOTICE },
      );
    } else if (outcome === NotificationToggleOutcome.GRANTED) {
      triggerToast('Browser alerts allowed', 'Evening reminders will alert on this device.', ToastVariant.SUCCESS);
    } else if (outcome === NotificationToggleOutcome.DISMISSED) {
      triggerToast('Permission Required', 'Notification permission was not granted.', ToastVariant.INFO);
    }
  };

  const actionSendTestPush = async () => {
    if (isGuest) {
      triggerToast('Account Required', 'Please sign in to test evening notifications.', ToastVariant.INFO);
      return;
    }

    const res = await sendTestPush();
    if (res.pushWarning) {
      triggerToast('Push Registration Notice', res.pushWarning, ToastVariant.WARNING);
    }

    if (!res.ok) {
      triggerToast('Notification test failed', res.error || 'Could not send test notification.', ToastVariant.ERROR);
      return;
    }

    if (res.dispatchedToBrowser) {
      triggerToast('Test sent', 'Notification dispatched to your browser.', ToastVariant.SUCCESS);
    } else {
      triggerToast(
        'Test sent',
        'Notification processed on server. Allow browser notifications to see desktop alerts.',
        ToastVariant.INFO,
      );
    }
  };

  const actionSaveSettings = async () => {
    if (isGuest) {
      onClose();
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast(
        'Account Required',
        'Please sign in or register to save notification preferences.',
        ToastVariant.INFO,
      );
      return;
    }

    const res = await saveSettings();
    if (res.pushWarning) {
      triggerToast('Push Registration Notice', res.pushWarning, ToastVariant.WARNING);
    }

    if (res.ok) {
      const freqLabel = frequency === NotificationFrequency.DAILY ? 'Every evening' : 'Weekends only';
      triggerToast(
        'Preferences saved',
        isEnabled
          ? `Evening reminders set for ${formattedReminderTime} (${freqLabel}).`
          : 'Evening reminders disabled on your profile.',
        ToastVariant.SUCCESS,
      );
      onClose();
    } else {
      triggerToast(
        'Failed to save settings',
        res.error || 'Please check your connection and try again.',
        ToastVariant.ERROR,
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
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            disabled={testing || saving || isGuest || !isEnabled}
            isLoading={testing}
            onClick={actionSendTestPush}
            leftIcon={<Icon icon={Send} size={IconSize.XS} />}
          >
            {testing ? 'Sending test...' : 'Send test notification'}
          </Button>

          {isGuest ? (
            <Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionSignInToEnable}>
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
                      : "Turn on to get reminders when tonight's activities go live."}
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

        <Stack
          lg
          className={cn(
            'transition-opacity duration-panel ease-decelerate',
            (isGuest || !isEnabled) && 'opacity-40 pointer-events-none select-none',
          )}
        >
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
                {
                  value: NotificationTime.KICKOFF_1800,
                  icon: '🌆',
                  label: '6:00 PM',
                  sublabel: 'Kickoff',
                },
                {
                  value: NotificationTime.PRIME_2000,
                  icon: '🌙',
                  label: '8:00 PM',
                  sublabel: 'Prime Vibe',
                },
                {
                  value: NotificationTime.LATE_2200,
                  icon: '🚀',
                  label: '10:00 PM',
                  sublabel: 'Late Night',
                },
              ]}
              value={selectedNotificationTime}
              onChange={actionSelectReminderTime}
            />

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

          <SelectableGroup<NotificationFrequency>
            label="Frequency"
            variant={SelectableItemVariant.TILE}
            gridClassName="grid grid-cols-2 gap-2"
            options={[
              {
                value: NotificationFrequency.DAILY,
                label: 'Every Evening',
                sublabel: '7 days a week',
              },
              {
                value: NotificationFrequency.WEEKENDS,
                label: 'Fri & Sat Nights Only',
                sublabel: 'Weekend moves only',
              },
            ]}
            value={frequency}
            onChange={actionSelectFrequency}
          />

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

                  <Stack xs>
                    <div className="text-body-strong">{NOTIFICATION_TITLE_EVENING}</div>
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
