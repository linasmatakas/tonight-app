import React from 'react';
import { Link } from '@tanstack/react-router';
import { Bell, MapPin } from 'lucide-react';
import { useViewport } from '#shared/hooks/ui';
import { useModal } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { LocationSearchBar } from '#domains/places/ui/LocationSearchBar';
import { Button, Dot, Icon, IconButton, Avatar, Tooltip, Row } from '#shared/ui';
import {
  AppRoutePath,
  AuthPromptReason,
  ModalType,
  ButtonVariant,
  ButtonSize,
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
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { isMobile } = useViewport();
  const canSetupNotifications = !user?.notificationsEnabled;
  const notificationLabel = canSetupNotifications ? 'Set up evening reminders' : 'Evening push reminders';
  const isAnonymous = user?.useAlias !== false;
  const userDisplayName = !user
    ? 'Guest'
    : isAnonymous
      ? user.anonymousAlias || 'Member'
      : user.displayName || user.email?.split('@')[0] || 'Member';

  const actionOpenCitySelector = () => {
    openModal(ModalType.CITY_SELECTOR);
  };

  const actionOpenNotifications = () => {
    openModal(ModalType.NOTIFICATION);
  };

  const actionOpenAuth = () => {
    openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
  };

  return (
    <header className="sticky top-0 z-header w-full bg-surface-primary/90 backdrop-blur-md">
      <div className="mx-auto flex flex-nowrap md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center justify-between gap-x-2 sm:gap-x-4 max-w-7xl px-page-x py-2 sm:py-3">
        {/* Brand */}
        <Link
          to={AppRoutePath.HOME}
          search={true}
          className="shrink-0 min-w-0 md:justify-self-start select-none focus-ring rounded-control"
        >
          <Row sm className="min-w-0">
            <div className="relative flex h-control aspect-square items-center justify-center rounded-control border border-accent-fill bg-surface-primary neon-glow-dual shrink-0">
              <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-8 w-8">
                <path d="M6 4H10V10H14V14H10V22H14V26H8L6 24V14H4V10H6V4Z" fill="var(--color-accent-content)" />
                <path d="M16 10H26L28 12V26H24V14H20V26H16V10Z" fill="var(--color-accent-secondary-content)" />
              </svg>
            </div>
            <div className="min-w-0 h-control py-0.5 flex flex-col justify-center md:justify-between">
              <span className="font-display text-heading sm:text-display font-bold tracking-tight leading-none flex items-center">
                <span className="text-accent-content neon-text-accent">to</span>
                <span className="text-accent-secondary-content neon-text-secondary animate-neon-flicker">nite</span>
              </span>
              <p className="hidden text-caption uppercase tracking-wider leading-none md:block">Plans & moves</p>
            </div>
          </Row>
        </Link>

        {/* Desktop & Tablet Location Search */}
        {!isMobile && (
          <Row center className="w-auto shrink-0 md:justify-self-center">
            <LocationSearchBar />
          </Row>
        )}

        {/* Right Actions */}
        <Row sm className="min-w-0 justify-end gap-1.5 sm:gap-2 md:justify-self-end">
          {/* Mobile Compact City Trigger */}
          {isMobile && (
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={actionOpenCitySelector}
              aria-label={`Switch city (${selectedCity.displayName})`}
              className="h-control min-w-0 max-w-[132px] px-2 gap-1"
            >
              <Icon icon={MapPin} size={IconSize.SM} tone={IconTone.ACCENT} className="shrink-0" />
              <span className="truncate text-body-small font-medium text-content-primary">{selectedCity.city}</span>
            </Button>
          )}

          {/* Notification Button */}
          <Tooltip placement={TooltipPlacement.BOTTOM} content={notificationLabel}>
            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              aria-label={notificationLabel}
              onClick={actionOpenNotifications}
              className="relative h-control w-auto aspect-square p-0 rounded-control shrink-0"
              icon={
                <>
                  <Icon icon={Bell} size={IconSize.SM} className="sm:h-4 sm:w-4" />
                  {canSetupNotifications && (
                    <Dot size={DotSize.SM} tone={DotTone.WARNING} className="absolute top-1.5 right-1.5" />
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
              className="h-control py-0 pr-2.5 pl-1.5 sm:pr-3 sm:pl-2 shrink-0"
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
                <span className="max-w-[70px] truncate sm:max-w-[130px]">{userDisplayName}</span>
              )}
            </Button>
          </Tooltip>
        </Row>
      </div>
      <div aria-hidden="true" className="w-full neon-hairline" />
    </header>
  );
}
