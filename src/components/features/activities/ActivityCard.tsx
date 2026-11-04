import React, { useState } from 'react';
import { MapPin, Clock, Trash2, Check, Share2, Home, Users } from 'lucide-react';
import { Activity, ModalType, PlanScope, ToastVariant, BadgeVariant, BadgeSize, ButtonVariant, ButtonSize, AvatarSize, AvatarColor, CardVariant } from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { getCategoryMeta } from '#shared/data/categories';
import { useActivities, useModal, useToast, useAuth } from '#shared/hooks';
import { formatTimeAgo } from '#shared/utils/time';
import { Card, Button, Badge, Avatar } from '#shared/ui';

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
    await togglePlusOne(activity.id);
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
    });
  };

  const actionDeleteActivity = () => {
    deleteActivity(activity.id);
  };

  return (
    <Card
      variant={isDoingThis ? CardVariant.ELEVATED : CardVariant.DEFAULT}
      className={`relative flex flex-col justify-between p-4.5 sm:p-5 backdrop-blur-sm transition-all duration-micro ease-decelerate ${
        isDoingThis
          ? '!border-violet-500/50 !bg-violet-950/20 shadow-md shadow-violet-900/20'
          : '!border-zinc-800/90 !bg-zinc-900/70'
      }`}
    >
      <div>
        {/* Header: Category & Community Status */}
        <div className="mb-3 flex items-center justify-between gap-2">
          {/* Category Pill & Your Post badge */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border ${catMeta.accentColor}`}
            >
              <span>{catMeta.emoji}</span>
              <span>{catMeta.name}</span>
            </span>
            {isMine && (
              <Badge variant={BadgeVariant.VIOLET} size={BadgeSize.XS} dot>
                Your Plan
              </Badge>
            )}
          </div>

          {/* Time Ago & Vibe */}
          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            {activity.vibe && (
              <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
                {activity.vibe}
              </Badge>
            )}
            <span>{formatTimeAgo(activity.createdAt instanceof Date ? activity.createdAt : new Date(activity.createdAt))}</span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base font-semibold tracking-tight text-zinc-100 sm:text-lg">
          {activity.title}
        </h3>

        {/* Description */}
        {activity.description && (
          <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
            {activity.description}
          </p>
        )}

        {/* Venue location & map link, City & Time details */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-zinc-400">
          {!isHome ? (
            <>
              {activity.venueOrPlace && (
                <Button
                  variant={ButtonVariant.GHOST}
                  size={ButtonSize.XS}
                  onClick={actionOpenVenueMap}
                  className="!inline-flex font-medium !text-amber-300 hover:!text-amber-200 !bg-amber-500/10 hover:!bg-amber-500/20 !border !border-amber-500/20 !px-2 !py-0.5 !rounded-md group/map"
                  title="View venue location & map"
                  leftIcon={<MapPin className="h-3 w-3 text-amber-400 shrink-0 group-hover/map:scale-110 transition-transform" />}
                >
                  <span className="truncate max-w-[150px]">{activity.venueOrPlace}</span>
                  <span className="text-[10px] text-amber-400/80 font-normal underline decoration-amber-400/50 ml-1">Map</span>
                </Button>
              )}

              {activity.city && (
                <span className="flex items-center gap-1 text-zinc-400">
                  {activity.venueOrPlace && <span className="h-1 w-1 rounded-full bg-zinc-600" />}
                  <span>{activity.city}</span>
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
              <Home className="h-3 w-3 text-amber-400 shrink-0" />
              <span>{getHomeSpaceDisplay(activity.venueOrPlace)}</span>
            </span>
          )}

          {activity.timeSlot ? (
            <span className="flex items-center gap-1 text-zinc-400">
              <Clock className="h-3 w-3 text-zinc-500" />
              <span>{activity.timeSlot}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-zinc-500 text-[11px]">
              <Clock className="h-3 w-3 text-zinc-600" />
              <span>Anytime</span>
            </span>
          )}
        </div>
      </div>

      {/* Footer: Anonymous Author & +1 Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-zinc-800/70 pt-3">
        {/* Author Badge */}
        <div className="flex items-center gap-2 min-w-0">
          <Avatar
            name={activity.anonymousAuthor?.alias || 'Anonymous Owl'}
            color={activity.anonymousAuthor?.avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.SM}
            isAnonymous={true}
          />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-zinc-200 truncate max-w-[110px] sm:max-w-[160px]">
              {activity.anonymousAuthor?.alias || 'Anonymous Owl'}
            </span>
            {isMine && (
              <span className="text-[10px] text-violet-400 font-medium">
                You created this
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Delete button for author */}
          {isMine && (
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.ICON}
              onClick={actionDeleteActivity}
              title={
                activity.plusOnesCount > 1
                  ? 'Leave plan & free your slot (remains active for others)'
                  : 'Delete plan from tonight feed'
              }
              className="!h-8 !w-8 !rounded-lg text-zinc-500 hover:!border-rose-500/30 hover:!bg-rose-500/10 hover:!text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}

          {/* Share button */}
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.ICON}
            onClick={actionShareClick}
            title="Share idea"
            className="!h-8 !w-8 !rounded-lg text-zinc-400 hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
          </Button>

          {/* Action: +1 Button (Active) or Joined Count Badge (Expired) */}
          {activity.isExpired ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-zinc-900/80 border border-zinc-800 text-zinc-400 select-none shrink-0"
              title={`${activity.plusOnesCount} ${activity.plusOnesCount === 1 ? 'person joined' : 'people joined'}`}
            >
              <Users className="h-3.5 w-3.5 text-zinc-500" />
              <span className="font-mono text-[11px] font-semibold text-zinc-300">{activity.plusOnesCount}</span>
            </div>
          ) : (
            <Button
              variant={isDoingThis ? ButtonVariant.GRADIENT : ButtonVariant.OUTLINE}
              size={ButtonSize.SM}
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
              className={`group relative !rounded-full !pl-1.5 !pr-2.5 sm:!pr-3 !py-1 text-xs shrink-0 ${
                isDoingThis
                  ? 'ring-2 ring-violet-400/50'
                  : '!border-violet-500/40 !bg-violet-950/40 !text-violet-200 hover:!border-violet-500 hover:!bg-violet-600 hover:!text-white'
              }`}
            >
              {isDoingThis ? (
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white shadow-sm">
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  </span>
                  <span className="font-semibold tracking-tight">I'm in</span>
                  <span className="font-mono text-[11px] font-bold bg-white/25 px-1.5 py-0.2 rounded-full text-white">
                    {activity.plusOnesCount}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/25 text-violet-300 font-extrabold group-hover:bg-white group-hover:text-violet-700 text-[11px] transition-all ${
                      animatingPlus ? 'scale-125' : ''
                    }`}
                  >
                    +1
                  </span>
                  <span className="font-semibold tracking-tight">I'm in</span>
                  <span className="font-mono text-[11px] font-bold rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 group-hover:border-violet-400/40 group-hover:text-white px-1.5 py-0.2 transition">
                    {activity.plusOnesCount}
                  </span>
                </div>
              )}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
