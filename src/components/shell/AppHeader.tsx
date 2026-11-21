import React from 'react';
import { Link } from '@tanstack/react-router';
import { Moon, Bell } from 'lucide-react';
import { useModal } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { LocationSearchBar } from '#domains/places/ui/LocationSearchBar';
import { Button, Dot, Icon, IconButton, Avatar, Tooltip, Badge, Row } from '#shared/ui';
import {
  AppRoutePath,
  AuthPromptReason,
  ModalType,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  DotSize,
  DotTone,
  TooltipPlacement,
  AvatarSize,
  AvatarColor,
  IconSize,
  IconTone,
} from '#shared/types';

export function AppHeader() {
  const openModal = useModal((s) => s.openModal);
  const user = useAuth((s) => s.user);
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
    <header className="sticky top-0 z-header w-full border-b border-line-subtle bg-surface-primary/90 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-4 gap-y-2 max-w-7xl px-page-x py-2 sm:py-3">
        {/* Brand */}
        <Link
          to={AppRoutePath.HOME}
          search={true}
          className="shrink-0 min-w-0 order-1 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line rounded-control"
        >
          <Row sm className="min-w-0">
            <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-control border border-accent-line bg-accent-surface shrink-0">
              <Icon icon={Moon} size={IconSize.MD} tone={IconTone.ACCENT} className="fill-accent-surface" />
              <Dot size={DotSize.MD} tone={DotTone.SUCCESS} className="absolute -top-1 -right-1" />
            </div>
            <div className="min-w-0">
              <Row xs>
                <span className="text-heading sm:text-display font-bold tracking-tight text-content-primary flex items-center">
                  to<span className="bg-gradient-to-r from-accent-content via-fuchsia-400 to-warning-content bg-clip-text text-transparent">nite</span>
                </span>
                <Badge variant={BadgeVariant.SUCCESS} size={BadgeSize.XS}>
                  LIVE
                </Badge>
              </Row>
              <p className="hidden text-caption uppercase tracking-wider md:block">Plans & moves</p>
            </div>
          </Row>
        </Link>

        {/* Location Search */}
        <Row center className="w-full sm:w-auto shrink-0 order-3 sm:order-2">
          <LocationSearchBar />
        </Row>

        {/* Right Actions */}
        <Row sm className="shrink-0 order-2 sm:order-3">
          {/* Notification Button */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={notificationLabel}>
            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              aria-label={notificationLabel}
              onClick={actionOpenNotifications}
              className="relative sm:h-9 sm:w-9"
              icon={
                <>
                  <Icon icon={Bell} size={IconSize.SM} className="sm:h-4 sm:w-4" />
                  {canSetupNotifications && (
                    <Dot
                      size={DotSize.SM}
                      tone={DotTone.WARNING}
                      className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5"
                    />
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
              className="py-1 pr-2.5 pl-1 sm:pr-3 sm:pl-1.5"
            >
              <Avatar
                name={userDisplayName}
                color={user?.avatarColor || AvatarColor.ZINC}
                size={AvatarSize.XS}
                isAnonymous={isAnonymous}
              />
              {!user ? (
                <span className="font-medium">SIGN IN</span>
              ) : (
                <span className="max-w-[70px] truncate sm:max-w-[130px]">
                  {userDisplayName}
                </span>
              )}
            </Button>
          </Tooltip>
        </Row>
      </div>
    </header>
  );
}
