import React from 'react';
import { Moon, Bell } from 'lucide-react';
import { useModal } from '../../context/ModalContext';
import { useAuth } from '../../context/AuthContext';
import { LocationSearchTop } from '../features/places/LocationSearchTop';
import { Button, Avatar, Tooltip } from '../ui';
import { AuthPromptReason, ModalType } from '../../types';

export const Header: React.FC = () => {
  const { openModal } = useModal();

  const { user } = useAuth();
  const notifEnabled = user?.notificationSettings?.enabled;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-4 max-w-7xl px-3 py-2 sm:px-6 sm:py-3">
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0 order-1">
          <div className="relative flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-amber-500 shadow-md shadow-violet-500/20 shrink-0">
            <Moon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 sm:h-2.5 sm:w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-amber-400"></span>
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-zinc-100">tonight</span>
              <span className="rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-violet-400 border border-violet-500/20">
                live
              </span>
            </div>
            <p className="hidden text-[11px] text-zinc-400 md:block">Plans & discovery</p>
          </div>
        </div>

        {/* Location Search - In center on sm+, full-width second row on mobile */}
        <div className="w-full sm:w-auto sm:flex-1 flex justify-center max-w-none sm:max-w-md px-0 sm:px-2 min-w-0 order-3 sm:order-2 mt-1.5 sm:mt-0">
          <LocationSearchTop />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 order-2 sm:order-3">
          {/* Notification Button */}
          <Tooltip placement="bottom" content={notifEnabled ? 'Push notifications active' : 'Evening Push Reminders'}>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => openModal(ModalType.NOTIFICATION)}
              className="relative !rounded-full !h-8 !w-8 sm:!h-9 sm:!w-9 text-zinc-300 hover:text-white"
            >
              <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {notifEnabled ? (
                <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-zinc-950" />
              ) : (
                <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-zinc-950 animate-pulse" />
              )}
            </Button>
          </Tooltip>

          {/* User Profile / Auth Pill */}
          <Tooltip placement="bottom" content={user?.isGuest ? 'Guest User — click to sign in or register' : 'Registered Member'}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openModal(ModalType.AUTH, AuthPromptReason.GENERAL)}
              className="!rounded-full !py-1 !pr-2.5 !pl-1 sm:!pr-3 sm:!pl-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <Avatar
                name={user?.useAlias !== false ? user?.anonymousAlias : user?.displayName || 'Member'}
                color={user?.avatarColor || 'bg-violet-600'}
                size="xs"
                isAnonymous={user?.useAlias !== false}
                className="mr-1.5"
              />
              {user?.isGuest ? (
                <span className="text-zinc-300 font-medium text-xs">Guest</span>
              ) : (
                <span className="max-w-[70px] truncate sm:max-w-[130px] text-xs">
                  {user?.useAlias !== false
                    ? user?.anonymousAlias || 'Member'
                    : user?.displayName || user?.email?.split('@')[0] || 'Member'}
                </span>
              )}
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
