import React from 'react';
import { Moon, Bell } from 'lucide-react';
import { useModal, useAuth } from '#shared/hooks';
import { LocationSearchBar } from '#features/places/LocationSearchBar';
import { Button, IconButton, Avatar, Tooltip } from '#shared/ui';
import { AuthPromptReason, ModalType, ButtonVariant, ButtonSize, TooltipPlacement, AvatarSize, AvatarColor } from '#shared/types';

export function AppHeader() {
  const { openModal } = useModal();
  const { user } = useAuth();
  const canSetupNotifications = !user?.notificationsEnabled;
  const notificationLabel = canSetupNotifications
    ? 'Set up evening reminders'
    : 'Evening push reminders';
  const isAnonymous = user?.useAlias !== false;
  const userDisplayName = !user
    ? 'Guest'
    : isAnonymous
      ? user.anonymousAlias || 'Member'
      : user.displayName || user.email?.split('@')[0] || 'Member';

  const actionOpenNotifications = () => {
    openModal(ModalType.NOTIFICATION);
  };

  const actionOpenAuth = () => {
    openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-4 max-w-7xl px-3 py-2 sm:px-6 sm:py-3">
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0 order-1 select-none">
          <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-950/50 shrink-0">
            <Moon className="h-4 w-4 text-violet-300 fill-violet-300/20" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center">
                to<span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">nite</span>
              </span>
              <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                LIVE
              </span>
            </div>
            <p className="hidden text-[10px] uppercase tracking-wider text-zinc-400 md:block">Plans & moves</p>
          </div>
        </div>

        {/* Location Search */}
        <div className="w-full sm:w-auto flex justify-center shrink-0 order-3 sm:order-2 mt-1.5 sm:mt-0">
          <LocationSearchBar />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 order-2 sm:order-3">
          {/* Notification Button */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={notificationLabel}>
            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              aria-label={notificationLabel}
              onClick={actionOpenNotifications}
              className="relative h-8 w-8 sm:h-9 sm:w-9 text-zinc-300 hover:text-white"
              icon={
                <>
                  <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {canSetupNotifications && (
                    <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </>
              }
            />
          </Tooltip>

          {/* User Profile / Auth Pill */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={!user ? 'Sign in or register' : 'Registered Member'}>
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={actionOpenAuth}
              className="!py-1 !pr-2.5 !pl-1 sm:!pr-3 sm:!pl-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <Avatar
                name={userDisplayName}
                color={user?.avatarColor || AvatarColor.ZINC}
                size={AvatarSize.XS}
                isAnonymous={isAnonymous}
                className="mr-1.5"
              />
              {!user ? (
                <span className="text-xs text-zinc-300 font-medium">SIGN IN</span>
              ) : (
                <span className="max-w-[70px] truncate sm:max-w-[130px] text-xs">
                  {userDisplayName}
                </span>
              )}
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
