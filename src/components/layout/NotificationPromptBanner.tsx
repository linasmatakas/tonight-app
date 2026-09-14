import React, { useState } from 'react';
import { Bell, X, Sparkles } from 'lucide-react';
import { useModal } from '../../context/ModalContext';
import { useFilters } from '../../context/FilterContext';
import { useAuth } from '../../context/AuthContext';
import { ModalType } from '../../types';
import { requestBrowserNotificationPermission, showBrowserNotification } from '../../utils/browserNotifications';
import { Button } from '../ui/Button';

export const NotificationPromptBanner: React.FC = () => {
  const { openModal, triggerToast } = useModal();
  const { selectedCity } = useFilters();
  const { user, updateNotifications } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  // If already enabled or user dismissed, don't show
  if (dismissed || user?.notificationSettings?.enabled) {
    return null;
  }

  const handleQuickEnable = async () => {
    const res = await requestBrowserNotificationPermission();
    if (res.ok && res.permission === 'granted') {
      const updateRes = await updateNotifications({ enabled: true, browserPermission: 'granted' });
      if (updateRes.success) {
        triggerToast("Evening reminders activated! 🌙", "We'll ping you at 6:00 PM with tonight's moves.", 'success');
        showBrowserNotification("Reminders enabled for tonight! 🌙", {
          body: `You'll get an alert at 6:00 PM with trending plans in ${selectedCity.city}.`,
          icon: '/favicon.ico',
        });
        setDismissed(true);
        return;
      }
      triggerToast("Could not activate reminders", updateRes.error || 'Please check your connection and try again.', 'error');
      return;
    }
    // Fallback: Open the modal
    openModal(ModalType.NOTIFICATION);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/40 via-zinc-900 to-indigo-950/30 p-4 shadow-sm backdrop-blur-sm">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setDismissed(true)}
        className="!absolute top-3 right-3 text-zinc-500 hover:text-zinc-300 !h-6 !w-6 !p-0"
        title="Dismiss banner"
      >
        <X className="h-4 w-4" />
      </Button>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pr-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/20">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-zinc-100 sm:text-sm">
                Get an Evening Reminder for Tonight
              </span>
              <span className="rounded-full bg-amber-500/10 px-2 py-0.2 text-[10px] font-semibold text-amber-400 border border-amber-500/20">
                Suggested
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Never wonder what to do. Get a ping at 6:00 PM to lock in your 3 activities or see what's trending in {selectedCity.displayName}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openModal(ModalType.NOTIFICATION)}
            className="!rounded-xl text-zinc-300 hover:text-white"
          >
            Customize Time
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleQuickEnable}
            leftIcon={<Sparkles className="h-3 w-3 text-amber-300" />}
            className="!rounded-xl shadow-sm shadow-violet-600/25"
          >
            Enable Push
          </Button>
        </div>
      </div>
    </div>
  );
};

