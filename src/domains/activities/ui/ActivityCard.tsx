import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { MapPin, Clock, Check, History, Share2, Home, Users } from 'lucide-react';
import {
  Activity,
  ActivityCardMode,
  ModalType,
  PlanScope,
  ToastVariant,
  BadgeVariant,
  BadgeSize,
  ButtonVariant,
  ButtonSize,
  AvatarSize,
  AvatarColor,
  CardVariant,
  DotSize,
  DotTone,
  IconSize,
  IconTone,
} from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { ActivitiesRoutePath, buildActivityShareUrl } from '../utils/activityRoutes';
import { ClipboardErrorReason, copyTextToClipboard } from '#shared/services/clipboardService';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { useModal, useToast } from '#shared/store/ui';
import { formatTimeAgo } from '#shared/utils/time';
import { Card, Divider, Dot, Button, IconButton, Badge, Avatar, Stack, Row, Icon } from '#shared/ui';
import { cn } from '#shared/utils/classNames';

export interface ActivityCardProps {
  activity: Activity;
  mode?: ActivityCardMode;
  isDoingThis: boolean;
  canPlanMore: boolean;
  isAuthenticated: boolean;
  onTogglePlusOne: (id: number) => Promise<unknown>;
  key?: React.Key;
}

export const ActivityCard = React.memo(function ActivityCard({
  activity,
  mode = ActivityCardMode.CARD,
  isDoingThis,
  canPlanMore,
  isAuthenticated,
  onTogglePlusOne,
}: ActivityCardProps) {
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);
  const [animatingPlus, setAnimatingPlus] = useState(false);
  const [copied, setCopied] = useState(false);
  const plusAnimTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    return () => {
      if (plusAnimTimerRef.current) {
        clearTimeout(plusAnimTimerRef.current);
      }
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const isDetail = mode === ActivityCardMode.DETAIL;
  const isHome = activity.scope === PlanScope.HOME;
  const catMeta = getCategoryMeta(activity.category, activity.scope);
  const isMine = !!activity.isAuthor;

  const actionPlusOneClick = async () => {
    if (isAuthenticated && (isDoingThis || canPlanMore)) {
      setAnimatingPlus(true);
      if (plusAnimTimerRef.current) {
        clearTimeout(plusAnimTimerRef.current);
      }
      plusAnimTimerRef.current = setTimeout(() => {
        setAnimatingPlus(false);
        plusAnimTimerRef.current = undefined;
      }, 600);
    }
    await onTogglePlusOne(activity.id);
  };

  const actionShareClick = async () => {
    const shareUrl = buildActivityShareUrl(activity.id);
    const result = await copyTextToClipboard(shareUrl);
    if (result.ok) {
      setCopied(true);
      triggerToast('Copied plan link to clipboard! 🌙', shareUrl, ToastVariant.SUCCESS);
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = setTimeout(() => {
        setCopied(false);
        copiedTimerRef.current = undefined;
      }, 2000);
      return;
    }

    if (result.reason === ClipboardErrorReason.UNAVAILABLE) {
      triggerToast('Clipboard unavailable', 'Your browser does not allow clipboard copying', ToastVariant.WARNING);
      return;
    }

    triggerToast('Could not copy to clipboard', 'Permission denied or clipboard unavailable', ToastVariant.ERROR);
  };

  const actionOpenVenueMap = () => {
    if (!activity.venueOrPlace) {
      return;
    }
    openModal(ModalType.VENUE_MAP, {
      venue: activity.venueOrPlace,
      city: activity.city ?? '',
      activityTitle: activity.title,
      lat: activity.lat,
      lng: activity.lng,
      address: activity.venueAddress,
      category: activity.category,
      canPlanHere: canPlanMore,
    });
  };

  const content = (
    <Stack lg between className="h-full">
      <Stack md>
        {/* Header: Category & Community Status */}
        <Row between sm>
          {/* Category Pill */}
          <Row wrap xs>
            <Badge
              size={BadgeSize.SM}
              leftIcon={
                <Icon icon={getCategoryIcon(catMeta.iconName)} size={IconSize.XS} className={catMeta.iconColor} />
              }
              className={catMeta.accentColor}
            >
              {catMeta.name}
            </Badge>
            {activity.isExpired && (
              <Badge
                variant={BadgeVariant.WARNING}
                size={BadgeSize.SM}
                leftIcon={<Icon icon={History} size={IconSize.XS} />}
                title="Archived plan from a past night"
              >
                Past
              </Badge>
            )}
          </Row>

          {/* Time Ago & Vibe */}
          <Row sm>
            {activity.vibe && (
              <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
                {activity.vibe}
              </Badge>
            )}
            <span className="text-caption">
              {formatTimeAgo(activity.createdAt instanceof Date ? activity.createdAt : new Date(activity.createdAt))}
            </span>
          </Row>
        </Row>

        {/* Title */}
        <h3 className="text-subheading font-semibold tracking-tight text-content-primary sm:text-heading">
          {isDetail ? (
            activity.title
          ) : (
            <Link
              to={ActivitiesRoutePath.DETAIL}
              params={{ activityId: String(activity.id) }}
              search={true}
              resetScroll={false}
              className="rounded-compact hover:text-accent-content transition-colors focus-visible:outline-none focus-visible:text-accent-secondary-content focus-visible:neon-text-secondary focus-visible:underline focus-visible:decoration-line-focus focus-visible:underline-offset-4"
            >
              {activity.title}
            </Link>
          )}
        </h3>

        {/* Venue location & map link, City & Time details */}
        <Row wrap sm>
          {!isHome ? (
            <>
              {activity.venueOrPlace && (
                <Button
                  variant={ButtonVariant.SECONDARY}
                  size={ButtonSize.XS}
                  compact
                  onClick={actionOpenVenueMap}
                  className="group/map"
                  title="View venue location & map"
                  leftIcon={
                    <Icon
                      icon={MapPin}
                      size={IconSize.XS}
                      tone={IconTone.MUTED}
                      className="group-hover/map:scale-110 transition-transform"
                    />
                  }
                >
                  <span className="truncate max-w-[200px]">{activity.venueOrPlace}</span>
                  <span className="text-micro text-content-muted font-normal underline decoration-line-default">
                    Map
                  </span>
                </Button>
              )}

              {activity.city && (
                <Row xs>
                  {activity.venueOrPlace && <Dot size={DotSize.MICRO} tone={DotTone.LINE} />}
                  <span className="text-body-muted">{activity.city}</span>
                </Row>
              )}
            </>
          ) : (
            <Badge
              variant={BadgeVariant.DEFAULT}
              size={BadgeSize.SM}
              compact
              leftIcon={<Icon icon={Home} size={IconSize.XS} tone={IconTone.MUTED} />}
            >
              {getHomeSpaceDisplay(activity.venueOrPlace)}
            </Badge>
          )}

          {activity.timeSlot ? (
            <Row xs>
              <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
              <span className="text-body-muted">{activity.timeSlot}</span>
            </Row>
          ) : (
            <Row xs>
              <Icon icon={Clock} size={IconSize.XS} tone={IconTone.MUTED} />
              <span className="text-caption">Anytime</span>
            </Row>
          )}
        </Row>
      </Stack>

      {/* Footer: Anonymous Author & +1 Actions */}
      <Stack md>
        <Divider decorative />
        <Row between>
          {/* Author Badge */}
          <Row sm className="min-w-0">
            <Avatar
              name={activity.anonymousAuthor?.alias || 'Anonymous Owl'}
              color={activity.anonymousAuthor?.avatarColor || AvatarColor.VIOLET}
              size={AvatarSize.SM}
            />
            <Stack none className="min-w-0">
              <span className="text-body-small leading-tight font-medium text-content-primary truncate max-w-[110px] sm:max-w-[160px]">
                {activity.anonymousAuthor?.alias || 'Anonymous Owl'}
              </span>
              {isMine && (
                <span className="text-micro leading-none text-accent-content font-medium">You created this</span>
              )}
            </Stack>
          </Row>

          {/* Action Buttons */}
          <Row sm className="shrink-0">
            {/* Share button */}
            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={actionShareClick}
              aria-label="Share idea"
              title="Share idea"
              icon={
                copied ? (
                  <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} />
                ) : (
                  <Icon icon={Share2} size={IconSize.SM} />
                )
              }
            />

            {/* Action: +1 Button (Active) or Joined Count Badge (Expired) */}
            {activity.isExpired ? (
              <Badge
                variant={BadgeVariant.DEFAULT}
                size={BadgeSize.MD}
                leftIcon={<Icon icon={Users} size={IconSize.SM} tone={IconTone.MUTED} />}
                title={`${activity.plusOnesCount} ${activity.plusOnesCount === 1 ? 'person joined' : 'people joined'}`}
              >
                <span className="font-mono">{activity.plusOnesCount}</span>
              </Badge>
            ) : (
              <Button
                variant={isDoingThis ? ButtonVariant.PRIMARY : ButtonVariant.ACCENT_SOFT}
                size={ButtonSize.SM}
                pill
                onClick={actionPlusOneClick}
                title={
                  !isAuthenticated
                    ? 'Sign in or register to join activities'
                    : isDoingThis
                      ? "You're in! Click to leave and free up your tonight slot."
                      : !canPlanMore
                        ? 'All 3 tonight slots are filled. Free a slot in your itinerary first.'
                        : "+1 I'm in! (Locks into your 3 tonight plans)"
                }
                className="group shrink-0"
              >
                {isDoingThis ? (
                  <>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-app-surface text-accent-content shadow-sm">
                      <Icon icon={Check} size={IconSize.XS} className="stroke-[2.5]" />
                    </span>
                    <span className="tracking-tight">I'm in</span>
                    <span className="font-mono text-micro font-bold bg-app-surface px-1.5 py-0.5 rounded-full text-accent-content">
                      {activity.plusOnesCount}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full bg-accent-surface text-accent-content font-extrabold group-hover:bg-accent-fill group-hover:text-content-on-accent text-micro transition-all',
                        animatingPlus && 'scale-125',
                      )}
                    >
                      +1
                    </span>
                    <span className="tracking-tight">I'm in</span>
                    <span className="font-mono text-micro font-bold rounded-full bg-surface-primary border border-line-default text-content-secondary group-hover:border-accent-line group-hover:text-content-primary px-1.5 py-0.5 transition">
                      {activity.plusOnesCount}
                    </span>
                  </>
                )}
              </Button>
            )}
          </Row>
        </Row>
      </Stack>
    </Stack>
  );

  if (isDetail) {
    return content;
  }

  return (
    <Card variant={isDoingThis ? CardVariant.ACCENT : CardVariant.DEFAULT} padded>
      {content}
    </Card>
  );
});
