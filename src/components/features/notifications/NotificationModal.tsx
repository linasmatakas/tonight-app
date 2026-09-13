import React, { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle, Send, Smartphone } from 'lucide-react';
import { useModal } from '../../../context/ModalContext';
import { useFilters } from '../../../context/FilterContext';
import { useAuth } from '../../../context/AuthContext';
import { NotificationFrequency, NotificationPermissionState, ModalType } from '../../../types';
import { Modal, Button, Label, SelectableItem } from '../../ui';

export const NotificationModal: React.FC = () => {
  const { activeModal, closeModal, triggerToast } = useModal();
  const { selectedCity } = useFilters();
  const isNotificationModalOpen = activeModal?.type === ModalType.NOTIFICATION;
  const { user, updateNotifications } = useAuth();

  const [reminderTime, setReminderTime] = useState<string>(user?.notificationSettings?.time || '18:00');
  const [frequency, setFrequency] = useState<NotificationFrequency>(
    (user?.notificationSettings?.frequency as NotificationFrequency) || NotificationFrequency.DAILY
  );
  const [testing, setTesting] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  const handleRequestPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setPermissionState(perm);
        if (perm === 'granted') {
          await updateNotifications({
            enabled: true,
            browserPermission: NotificationPermissionState.GRANTED,
            time: reminderTime,
            frequency,
          });
          triggerToast('Push notifications enabled! 🔔', `We will remind you at ${reminderTime === '18:00' ? '6:00 PM' : reminderTime}`);
          // Send instant welcome notification
          new Notification("You're all set for tonight! 🌙", {
            body: `We'll remind you at evening kickoff so you never miss what's happening in ${selectedCity.city}.`,
            icon: '/favicon.ico',
          });
        } else {
          await updateNotifications({
            enabled: false,
            browserPermission: NotificationPermissionState.DENIED,
          });
          triggerToast('Notification permission denied or blocked in browser');
        }
      } catch (e) {
        console.error('Error requesting notification permission:', e);
      }
    } else {
      triggerToast('Web notifications not supported in this browser environment');
    }
  };

  const handleSendTestPush = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: selectedCity.city }),
      });

      if (res.ok) {
        const data = await res.json();
        const { title, body, icon } = data.notification;

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(title, {
            body,
            icon,
          });
        }

        // Also trigger in-app toast for visual demonstration
        triggerToast(title, body);
      }
    } catch (e) {
      console.error('Error testing push notification:', e);
    } finally {
      setTesting(false);
    }
  };

  const handleSaveSettings = async () => {
    await updateNotifications({
      time: reminderTime,
      frequency,
      enabled: permissionState === 'granted',
    });
    triggerToast('Reminder settings saved! ✨');
    closeModal();
  };

  return (
    <Modal
      isOpen={isNotificationModalOpen}
      onClose={closeModal}
      maxWidth="md"
      icon={<Bell className="h-4 w-4" />}
      title="Evening Push Reminders"
      subtitle={`Never miss an evening move. Get a gentle reminder to add your plans or see what's trending in ${selectedCity.displayName}.`}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="xs"
            disabled={testing}
            isLoading={testing}
            onClick={handleSendTestPush}
            leftIcon={<Send className="h-3 w-3" />}
            className="text-violet-400 hover:text-violet-300 hover:bg-violet-950/30"
          >
            {testing ? 'Sending test...' : 'Send test notification'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveSettings}
          >
            Save Preferences
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Live Status Pill */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
          <div className="flex items-center gap-2 text-xs">
            {permissionState === 'granted' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
            )}
            <div>
              <span className="font-semibold text-zinc-200">
                {permissionState === 'granted' ? 'Browser Push: Active' : 'Browser Push: Needs Permission'}
              </span>
              <p className="text-[11px] text-zinc-400">
                {permissionState === 'granted'
                  ? 'Notifications are allowed on this device.'
                  : 'Click below to enable instant evening alerts.'}
              </p>
            </div>
          </div>
          {permissionState !== 'granted' && (
            <Button
              variant="primary"
              size="xs"
              onClick={handleRequestPermission}
            >
              Enable
            </Button>
          )}
        </div>

        {/* Preferred Reminder Time */}
        <div>
          <Label variant="uppercase-muted" className="mb-2">
            Preferred Evening Check-in Time
          </Label>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <SelectableItem
              variant="card"
              isSelected={reminderTime === '18:00'}
              onClick={() => setReminderTime('18:00')}
              icon="🌆"
              label="6:00 PM"
              sublabel="Kickoff"
            />
            <SelectableItem
              variant="card"
              isSelected={reminderTime === '20:00'}
              onClick={() => setReminderTime('20:00')}
              icon="🌙"
              label="8:00 PM"
              sublabel="Prime Vibe"
            />
            <SelectableItem
              variant="card"
              isSelected={reminderTime === '22:00'}
              onClick={() => setReminderTime('22:00')}
              icon="🚀"
              label="10:00 PM"
              sublabel="Late Night"
            />
          </div>
        </div>

        {/* Frequency */}
        <div>
          <Label variant="uppercase-muted" className="mb-1.5">
            Frequency
          </Label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <SelectableItem
              variant="tile"
              isSelected={frequency === 'daily'}
              onClick={() => setFrequency('daily' as NotificationFrequency)}
              label="Every Evening"
            />
            <SelectableItem
              variant="tile"
              isSelected={frequency === 'weekends'}
              onClick={() => setFrequency('weekends' as NotificationFrequency)}
              label="Fri & Sat Nights Only"
            />
          </div>
        </div>

        {/* Preview of Notification Card */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1.5">
            <Smartphone className="h-3.5 w-3.5 text-zinc-500" />
            <span>Notification Preview:</span>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 shadow-sm">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-zinc-200">What's the move tonight? 🌙</span>
              <span className="text-[10px] text-zinc-500">tonight</span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              3 activity slots open for tonight. See what others are doing in {selectedCity.city}!
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
