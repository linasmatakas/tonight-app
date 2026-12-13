import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { MapPin, LocateFixed, Clock, Check, History, Share2, Home, Users, Plus } from 'lucide-react';
import {
  Activity,
  ActivityCardMode,
  LocationKind,
  ModalType,
  PlanScope,
  PlusOneAction,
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
  TooltipPlacement,
} from '#shared/types';
import { getHomeSpaceDisplay, resolveActivityLocationDisplay } from '#shared/utils/activity';
import { ActivitiesRoutePath, buildActivityShareUrl } from '../utils/activityRoutes';
import { ClipboardErrorReason, copyTextToClipboard } from '#shared/services/clipboardService';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { useModal, useToast } from '#shared/store/ui';
import { resolveAvailableTonightSlot } from '../store/useTonightItinerary';
import { formatTimeAgo } from '#shared/utils/time';
import { Card, Divider, Dot, Button, IconButton, Badge, Avatar, Stack, Row, Icon, Tooltip } from '#shared/ui';

export interface ActivityCardProps {
  activity: Activity;
  mode?: ActivityCardMode;
  isDoingThis: boolean;
  canPlanMore: boolean;
  isAuthenticated: boolean;
  onTogglePlusOne: (id: number, action: PlusOneAction) => Promise<unknown>;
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
  const queryClient = useQueryClient();
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const isDetail = mode === ActivityCardMode.DETAIL;
  const isHome = activity.scope === PlanScope.HOME;
  const catMeta = getCategoryMeta(activity.category, activity.scope);
  const isMine = !!activity.isAuthor;
  const isSlotsFull = isAuthenticated && !isDoingThis && !canPlanMore;
  const goingLabel = activity.isExpired ? `${activity.plusOnesCount} went` : `${activity.plusOnesCount} going`;
  const joinTooltipContent = !isAuthenticated
    ? 'Sign in to join tonight plans'
    : isDoingThis
      ? 'In your tonight itinerary — click to leave'
      : isSlotsFull
        ? 'All 3 tonight slots are full — free one in your itinerary to join'
        : undefined;

  const actionPlusOneClick = async () => {
    await onTogglePlusOne(activity.id, isDoingThis ? PlusOneAction.LEAVE : PlusOneAction.JOIN);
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

  const locationDisplay = resolveActivityLocationDisplay(activity);
  const isCustomPin = locationDisplay.kind === LocationKind.CUSTOM_PIN;

  const actionOpenVenueMap = () => {
    if (!locationDisplay.hasCoords || !locationDisplay.label) {
      return;
    }
    openModal(ModalType.VENUE_MAP, {
      venue: locationDisplay.label,
      city: activity.city ?? '',
      activityTitle: activity.title,
      lat: activity.lat,
      lng: activity.lng,
      address: activity.venueAddress,
      locationKind: locationDisplay.kind,
      category: activity.category,
      canPlanHere: canPlanMore,
      resolveAvailableSlot: () => resolveAvailableTonightSlot(queryClient),
    });
  };

  const content = (
    <Stack lg between className="h-full min-w-0">
      <Stack md className="min-w-0">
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
                variant={BadgeVariant.MUTED}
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
              {locationDisplay.hasCoords && locationDisplay.label ? (
                <Button
                  variant={ButtonVariant.SECONDARY}
                  size={ButtonSize.XS}
                  compact
                  onClick={actionOpenVenueMap}
                  className="group/map"
                  title={isCustomPin ? 'View custom pin on map' : 'View venue location & map'}
                  leftIcon={
                    <Icon
                      icon={isCustomPin ? LocateFixed : MapPin}
                      size={IconSize.XS}
                      tone={isCustomPin ? IconTone.ACCENT : IconTone.MUTED}
                      className="group-hover/map:scale-110 transition-transform"
                    />
                  }
                >
                  <span className="truncate max-w-[200px]">{locationDisplay.label}</span>
                  <span className="text-micro text-content-muted font-normal underline decoration-line-default">
                    Map
                  </span>
                </Button>
              ) : locationDisplay.label ? (
                <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.SM} compact>
                  <span className="truncate max-w-[200px]">{locationDisplay.label}</span>
                </Badge>
              ) : undefined}

              {activity.city && (
                <Row xs>
                  {locationDisplay.label && <Dot size={DotSize.MICRO} tone={DotTone.LINE} />}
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

      {/* Footer: Author & Attendance + Actions */}
      <Stack md className="min-w-0">
        <Divider decorative />
        <Row wrap between className="min-w-0">
          {/* Author & Going Count */}
          <Row sm className="min-w-0 max-w-full">
            <Avatar
              name={activity.anonymousAuthor?.alias || 'Anonymous Owl'}
              color={activity.anonymousAuthor?.avatarColor || AvatarColor.VIOLET}
              size={AvatarSize.SM}
            />
            <Stack none className="min-w-0">
              <Row xs className="min-w-0">
                <span className="text-body-small leading-tight font-medium text-content-primary truncate">
                  {activity.anonymousAuthor?.alias || 'Anonymous Owl'}
                </span>
                <span className="text-body-muted leading-tight shrink-0" aria-hidden="true">
                  ·
                </span>
                <span className="text-body-muted leading-tight inline-flex items-center gap-1 shrink-0 whitespace-nowrap tabular-nums">
                  <Icon icon={Users} size={IconSize.XS} tone={IconTone.MUTED} />
                  {goingLabel}
                </span>
              </Row>
              {isMine && (
                <span className="text-micro leading-none text-accent-content font-medium">You created this</span>
              )}
            </Stack>
          </Row>

          {/* Action Buttons */}
          <Row sm className="ml-auto shrink-0">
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

            {/* Join / Going Action (Active plans only) */}
            {!activity.isExpired && (
              <Tooltip content={joinTooltipContent} placement={TooltipPlacement.TOP} disabled={!joinTooltipContent}>
                <Button
                  variant={!isDoingThis && !isSlotsFull ? ButtonVariant.ACCENT_SOFT : ButtonVariant.SECONDARY}
                  size={ButtonSize.SM}
                  onClick={actionPlusOneClick}
                  aria-pressed={isDoingThis}
                  aria-disabled={isSlotsFull ? 'true' : undefined}
                  leftIcon={
                    isDoingThis ? (
                      <Icon icon={Check} size={IconSize.SM} tone={IconTone.ACCENT} />
                    ) : (
                      <Icon icon={Plus} size={IconSize.SM} tone={isSlotsFull ? IconTone.MUTED : undefined} />
                    )
                  }
                  className={isSlotsFull ? 'shrink-0 opacity-60 hover:opacity-75 text-content-muted' : 'shrink-0'}
                >
                  {isDoingThis ? 'Going' : "I'm in"}
                </Button>
              </Tooltip>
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
    <Card variant={isDoingThis ? CardVariant.ACCENT : CardVariant.DEFAULT} padded className="min-w-0">
      {content}
    </Card>
  );
});
