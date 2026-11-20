import React, { useState } from 'react';
import { MapPin, Clock, Trash2, Check, Share2, Home, Users } from 'lucide-react';
import { Activity, AuthPromptReason, ModalType, PlanScope, ToastVariant, BadgeVariant, BadgeSize, ButtonVariant, ButtonSize, AvatarSize, AvatarColor, CardVariant, DotSize, DotTone, IconSize, IconTone } from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { getCategoryMeta } from '#shared/data/categories';
import { useModal, useToast } from '#shared/hooks';
import { useAuth } from '#domains/auth';
import {
  useActivities,
  ActivityMutationErrorCode,
} from '../store/useActivities';
import { formatTimeAgo } from '#shared/utils/time';
import { Card, Divider, Dot, Button, IconButton, Badge, Avatar, Stack, Row, Icon } from '#shared/ui';
import { cn } from '#shared/utils/classNames';

export interface ActivityCardProps {
  activity: Activity;
  key?: React.Key;
}

export function ActivityCard({ activity }: ActivityCardProps) {
  const {
    togglePlusOne,
    deleteActivity,
    myTonightActivities,
    mySlotsRemaining,
  } = useActivities();
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { user } = useAuth();
  const [animatingPlus, setAnimatingPlus] = useState(false);
  const [copied, setCopied] = useState(false);

  const isDoingThis = !!activity.hasPlusOned || myTonightActivities.some(
    (a) => a.id === activity.id || a.title.toLowerCase() === activity.title.toLowerCase()
  );

  const isHome = activity.scope === PlanScope.HOME;

  const catMeta = getCategoryMeta(activity.category, activity.scope);
  const isMine = !!activity.isAuthor;

  const actionPlusOneClick = async () => {
    setAnimatingPlus(true);
    setTimeout(() => setAnimatingPlus(false), 600);
    const res = await togglePlusOne(activity.id);
    if (res.ok) {
      if (res.joined) {
        triggerToast('Doing this too! 🔥', 'Locked into your tonight itinerary.', ToastVariant.SUCCESS);
      } else {
        triggerToast('Left plan', 'You freed up a slot in your tonight itinerary.', ToastVariant.INFO);
      }
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.PLUS_ONE);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.PLAN_EXPIRED) {
      triggerToast('Plan Closed', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
      triggerToast('All 3 tonight slots full!', res.error, ToastVariant.WARNING);
    } else {
      triggerToast('Could not update plan', res.error, ToastVariant.ERROR);
    }
  };

  const actionShareClick = () => {
    const venueLabel = isHome
      ? getHomeSpaceDisplay(activity.venueOrPlace)
      : (activity.venueOrPlace || catMeta.name);
    const shareText = isHome
      ? `Tonight: "${activity.title}" (${venueLabel}) via Tonight app`
      : `Tonight in ${activity.city}: "${activity.title}" (${venueLabel}) via Tonight app`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText)
        .then(() => {
          setCopied(true);
          triggerToast('Copied plan to clipboard! 🌙', undefined, ToastVariant.SUCCESS);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          triggerToast(
            'Could not copy to clipboard',
            'Permission denied or clipboard unavailable',
            ToastVariant.ERROR
          );
        });
    } else {
      triggerToast(
        'Clipboard unavailable',
        'Your browser does not allow clipboard copying',
        ToastVariant.WARNING
      );
    }
  };

  const actionOpenVenueMap = () => {
    if (!activity.venueOrPlace) {return;}
    openModal(ModalType.VENUE_MAP, {
      venue: activity.venueOrPlace,
      city: activity.city,
      activityTitle: activity.title,
      lat: activity.lat,
      lng: activity.lng,
      address: activity.venueAddress,
      category: activity.category,
      canPlanHere: mySlotsRemaining > 0,
    });
  };

  const actionDeleteActivity = async () => {
    const res = await deleteActivity(activity.id);
    if (res.ok) {
      if (res.keptForOthers) {
        triggerToast(
          'Slot freed 🌙',
          'You left this plan. It remains active for the other planners.',
          ToastVariant.INFO
        );
      } else {
        triggerToast('Plan deleted', 'Your plan was removed from tonight.', ToastVariant.INFO);
      }
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.GENERAL);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else {
      triggerToast('Could not remove plan', res.error, ToastVariant.ERROR);
    }
  };

  return (
    <Card
      variant={isDoingThis ? CardVariant.ACCENT : CardVariant.DEFAULT}
      padded
    >
      <Stack lg between className="h-full">
        <Stack md>
        {/* Header: Category & Community Status */}
        <Row between sm>
          {/* Category Pill & Your Post badge */}
          <Row wrap xs>
            <Badge
              size={BadgeSize.SM}
              leftIcon={<span>{catMeta.emoji}</span>}
              className={catMeta.accentColor}
            >
              {catMeta.name}
            </Badge>
            {isMine && (
              <Badge variant={BadgeVariant.ACCENT} size={BadgeSize.XS} dot>
                Your Plan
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
            <span className="text-caption">{formatTimeAgo(activity.createdAt instanceof Date ? activity.createdAt : new Date(activity.createdAt))}</span>
          </Row>
        </Row>

        {/* Title & Description */}
        <Stack xs>
          <h3 className="text-subheading font-semibold tracking-tight text-content-primary sm:text-heading">
            {activity.title}
          </h3>

          {activity.description && (
            <p className="text-body-muted line-clamp-2 leading-relaxed">
              {activity.description}
            </p>
          )}
        </Stack>

        {/* Venue location & map link, City & Time details */}
        <Row wrap sm>
          {!isHome ? (
            <>
              {activity.venueOrPlace && (
                <Button
                  variant={ButtonVariant.WARNING_SOFT}
                  size={ButtonSize.XS}
                  compact
                  onClick={actionOpenVenueMap}
                  className="group/map"
                  title="View venue location & map"
                  leftIcon={<Icon icon={MapPin} size={IconSize.XS} tone={IconTone.WARNING} className="group-hover/map:scale-110 transition-transform" />}
                >
                  <span className="truncate max-w-[150px]">{activity.venueOrPlace}</span>
                  <span className="text-micro text-warning-content font-normal underline decoration-warning-line">Map</span>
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
              variant={BadgeVariant.WARNING}
              size={BadgeSize.SM}
              compact
              leftIcon={<Icon icon={Home} size={IconSize.XS} tone={IconTone.WARNING} />}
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
              isAnonymous={true}
            />
            <Stack none className="min-w-0">
              <span className="text-body-small font-medium text-content-primary truncate max-w-[110px] sm:max-w-[160px]">
                {activity.anonymousAuthor?.alias || 'Anonymous Owl'}
              </span>
              {isMine && (
                <span className="text-micro text-accent-content font-medium">
                  You created this
                </span>
              )}
            </Stack>
          </Row>

          {/* Action Buttons */}
          <Row sm className="shrink-0">
            {/* Delete button for author */}
            {isMine && (
              <IconButton
                variant={ButtonVariant.DANGER_GHOST}
                size={ButtonSize.SM}
                onClick={actionDeleteActivity}
                aria-label={activity.plusOnesCount > 1 ? 'Leave plan' : 'Delete plan'}
                title={
                  activity.plusOnesCount > 1
                    ? 'Leave plan & free your slot (remains active for others)'
                    : 'Delete plan from tonight feed'
                }
                icon={<Icon icon={Trash2} size={IconSize.SM} />}
              />
            )}

            {/* Share button */}
            <IconButton
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.SM}
              onClick={actionShareClick}
              aria-label="Share idea"
              title="Share idea"
              icon={copied ? <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} /> : <Icon icon={Share2} size={IconSize.SM} />}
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
                variant={isDoingThis ? ButtonVariant.GRADIENT : ButtonVariant.ACCENT_SOFT}
                size={ButtonSize.SM}
                pill
                onClick={actionPlusOneClick}
                title={
                  !user
                    ? 'Sign in or register to join activities'
                    : isDoingThis
                    ? "You're in! Click to leave and free up your tonight slot."
                    : mySlotsRemaining <= 0
                    ? 'All 3 tonight slots are filled. Free a slot in your itinerary first.'
                    : "+1 I'm in! (Locks into your 3 tonight plans)"
                }
                className="group shrink-0"
              >
                {isDoingThis ? (
                  <>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 text-white shadow-sm">
                      <Icon icon={Check} size={IconSize.XS} className="stroke-[2.5]" />
                    </span>
                    <span className="tracking-tight">I'm in</span>
                    <span className="font-mono text-micro font-bold bg-white/25 px-1.5 py-0.5 rounded-full text-white">
                      {activity.plusOnesCount}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full bg-accent-surface text-accent-content font-extrabold group-hover:bg-white group-hover:text-accent-fill text-micro transition-all',
                        animatingPlus && 'scale-125'
                      )}
                    >
                      +1
                    </span>
                    <span className="tracking-tight">I'm in</span>
                    <span className="font-mono text-micro font-bold rounded-full bg-surface-primary border border-line-default text-content-secondary group-hover:border-accent-line group-hover:text-white px-1.5 py-0.5 transition">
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
    </Card>
  );
}
