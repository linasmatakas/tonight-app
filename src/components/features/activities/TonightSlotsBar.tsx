import React from 'react';
import { Plus, Trash2, Clock, MapPin, Sparkles, CheckCircle, Flame, Home, Lock } from 'lucide-react';
import { useActivities, useFilters, useModal, useAuth } from '#shared/hooks';
import { getCategoryMeta } from '#shared/data/categories';
import { AuthPromptReason, ModalType, PlanScope, ScopeFilter, ButtonVariant, ButtonSize, BadgeVariant, BadgeSize } from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { Badge, Tooltip, Button } from '#shared/ui';

export function TonightSlotsBar() {
  const {
    myTonightActivities,
    mySlotsUsed,
    maxSlots,
    deleteActivity,
  } = useActivities();
  const { scope } = useFilters();
  const { openModal } = useModal();
  const { user } = useAuth();
  const isGuest = !user;

  const slots = [0, 1, 2];

  const actionOpenSuggestions = () => {
    openModal(ModalType.SUGGESTIONS);
  };

  const actionOpenVenueMap = (activity: (typeof myTonightActivities)[number]) => () => {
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

  const actionDeleteSlotActivity = (activityId: number) => () => {
    void deleteActivity(activityId);
  };

  const actionClickEmptySlot = () => {
    if (isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
    } else if (mySlotsUsed < maxSlots) {
      openModal(ModalType.ADD_ACTIVITY, {
        scope: scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      });
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 backdrop-blur-sm sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-950/50 text-violet-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-zinc-100 sm:text-lg">Your Tonight Itinerary</h2>
            <p className="text-[11px] text-zinc-400">
              {mySlotsUsed === 0
                ? 'Choose or add up to 3 activities for tonight. Only 3 per day allowed!'
                : mySlotsUsed < maxSlots
                ? `You have locked in ${mySlotsUsed} of ${maxSlots} activities for tonight.`
                : 'All 3 slots locked in for tonight! You are ready to go.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mySlotsUsed < maxSlots && (
            <Button
              variant={ButtonVariant.OUTLINE}
              size={ButtonSize.XS}
              leftIcon={<Sparkles className="h-3 w-3 text-amber-400" />}
              onClick={actionOpenSuggestions}
              title="Get ideas to fill your itinerary"
              className="!text-amber-300 !bg-amber-500/10 !border !border-amber-500/30 hover:!bg-amber-500/20"
            >
              Ideas
            </Button>
          )}

          <Tooltip content={mySlotsUsed >= maxSlots ? 'All 3 slots filled for tonight' : `${maxSlots - mySlotsUsed} slots remaining`}>
            <Badge
              variant={mySlotsUsed >= maxSlots ? BadgeVariant.EMERALD : BadgeVariant.DEFAULT}
              size={BadgeSize.SM}
              dot={mySlotsUsed >= maxSlots}
              leftIcon={mySlotsUsed >= maxSlots ? <CheckCircle className="h-3 w-3 text-emerald-400" /> : undefined}
            >
              <span className="font-semibold text-zinc-200">{mySlotsUsed}</span>
              <span className="text-zinc-500 mx-0.5">/</span>
              <span>{maxSlots} slots</span>
            </Badge>
          </Tooltip>
        </div>
      </div>

      {/* 3 Slots Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {slots.map((index) => {
          const activity = myTonightActivities[index];

          if (activity) {
            const catMeta = getCategoryMeta(activity.category, activity.scope);
            return (
              <div
                key={activity.id}
                className="group relative flex min-h-[125px] flex-col justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-3.5 transition-all duration-micro ease-decelerate hover:border-violet-500/50 hover:bg-zinc-900/90 shadow-sm"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                      <span>{catMeta.emoji}</span>
                      <span>{catMeta.name}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-violet-400">Slot {index + 1}</span>
                  </div>

                  <h3 className="line-clamp-2 text-xs font-semibold text-zinc-100 sm:text-sm">
                    {activity.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                    {activity.scope === PlanScope.HOME ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        <Home className="h-3 w-3 text-amber-400 shrink-0" />
                        <span className="truncate max-w-[120px]">{getHomeSpaceDisplay(activity.venueOrPlace)}</span>
                      </span>
                    ) : activity.venueOrPlace ? (
                      <Button
                        variant={ButtonVariant.GHOST}
                        size={ButtonSize.XS}
                        leftIcon={<MapPin className="h-3 w-3 text-amber-400 shrink-0" />}
                        onClick={actionOpenVenueMap(activity)}
                        className="!inline-flex !items-center !gap-1 !font-medium !text-amber-300 hover:!text-amber-200 !bg-amber-500/10 hover:!bg-amber-500/20 !border !border-amber-500/20 !px-2 !py-0.5 !rounded !text-[11px]"
                        title="View venue location & map"
                      >
                        <span className="truncate max-w-[110px]">{activity.venueOrPlace}</span>
                        <span className="text-[9px] text-amber-400/80 underline ml-0.5">Map</span>
                      </Button>
                    ) : undefined}
                    {activity.timeSlot ? (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-zinc-500" />
                        <span>{activity.timeSlot}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-zinc-500 text-[10px]">
                        <Clock className="h-3 w-3 text-zinc-600" />
                        <span>Anytime</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-900 pt-2 text-[10px]">
                  {activity.plusOnesCount && activity.plusOnesCount > 1 ? (
                    <span className="flex items-center gap-1 text-amber-400 font-medium truncate">
                      <Flame className="h-3 w-3 text-amber-400 shrink-0" />
                      <span>{activity.plusOnesCount} in tonight</span>
                    </span>
                  ) : (
                    <span className="truncate text-emerald-400/90 font-medium">✓ Locked for tonight</span>
                  )}
                  <Button
                    variant={ButtonVariant.GHOST}
                    size={ButtonSize.XS}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={actionDeleteSlotActivity(activity.id)}
                    title="Remove to free up this slot"
                    className="!inline-flex !items-center !gap-1 !rounded !px-1.5 !py-0.5 !text-[10px] !text-zinc-500 hover:!bg-zinc-800 hover:!text-rose-400"
                  >
                    Free
                  </Button>
                </div>
              </div>
            );
          }

          return (
            <button
              type="button"
              key={`empty-${index}`}
              onClick={actionClickEmptySlot}
              className="flex min-h-[125px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-800/80 bg-zinc-950/40 p-4 text-center transition-all duration-micro ease-decelerate hover:border-violet-500/50 hover:bg-zinc-900/40 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 group-hover:bg-violet-600/20 group-hover:text-violet-400 transition-colors">
                {isGuest ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </div>
              <span className="mt-2 text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors block text-center">
                Plan Slot #{index + 1}
              </span>
              <span className="mt-1 text-[11px] text-zinc-500 group-hover:text-zinc-400 transition-colors block text-center">
                {isGuest ? 'Sign in to add plans' : 'Tap to add what you’re doing'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
