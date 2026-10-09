import React from 'react';
import { Moon, Bell } from 'lucide-react';
import { useModal, useAuth } from '#shared/hooks';
import { LocationSearchBar } from '#features/places/LocationSearchBar';
import { Button, Avatar, Tooltip } from '#shared/ui';
import { AuthPromptReason, ModalType, ButtonVariant, ButtonSize, TooltipPlacement, AvatarSize, AvatarColor } from '#shared/types';

export function AppHeader() {
  const { openModal } = useModal();
  const { user } = useAuth();
  const canSetupNotifications = !user?.notificationsEnabled;

  const actionOpenNotifications = () => {
    openModal(ModalType.NOTIFICATION);
  };

  const actionOpenAuth = () => {
    openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-850 bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-4 max-w-7xl px-3 py-2 sm:px-6 sm:py-3">
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 order-1 select-none">
          <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-fuchsia-500 shadow-md shadow-violet-500/25 shrink-0 ring-1 ring-white/15">
            <Moon className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-white fill-white/20" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400"></span>
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center">
                to<span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">nite</span>
              </span>
              <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-emerald-400 border border-emerald-500/30">
                live
              </span>
            </div>
            <p className="hidden text-[10px] uppercase tracking-wider text-zinc-400 md:block font-medium">Plans & moves</p>
          </div>
        </div>

        {/* Location Search */}
        <div className="w-full sm:w-auto sm:flex-1 flex justify-center max-w-none sm:max-w-md px-0 sm:px-2 min-w-0 order-3 sm:order-2 mt-1.5 sm:mt-0">
          <LocationSearchBar />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 order-2 sm:order-3">
          {/* Notification Button */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={canSetupNotifications ? 'Set up evening reminders' : 'Evening push reminders'}>
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.ICON}
              onClick={actionOpenNotifications}
              className="relative !rounded-full !h-8 !w-8 sm:!h-9 sm:!w-9 text-zinc-300 hover:text-white"
            >
              <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {canSetupNotifications && (
                <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-zinc-950" />
              )}
            </Button>
          </Tooltip>

          {/* User Profile / Auth Pill */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={!user || user.isGuest ? 'Sign in or register' : 'Registered Member'}>
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={actionOpenAuth}
              className="!rounded-full !py-1 !pr-2.5 !pl-1 sm:!pr-3 sm:!pl-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <Avatar
                name={user?.useAlias !== false ? (user?.anonymousAlias || 'Guest') : user?.displayName || 'Member'}
                color={user?.avatarColor || AvatarColor.ZINC}
                size={AvatarSize.XS}
                isAnonymous={user?.useAlias !== false}
                className="mr-1.5"
              />
              {!user || user.isGuest ? (
                <span className="text-zinc-300 font-medium text-xs">Sign In</span>
              ) : (
                <span className="max-w-[70px] truncate sm:max-w-[130px] text-xs">
                  {user.useAlias !== false
                    ? user.anonymousAlias || 'Member'
                    : user.displayName || user.email?.split('@')[0] || 'Member'}
                </span>
              )}
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
