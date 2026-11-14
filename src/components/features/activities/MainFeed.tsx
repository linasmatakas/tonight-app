import React, { useState } from 'react';
import { useActivities, useFilters, useModal, useAuth, useToast } from '#shared/hooks';
import { TonightSlotsBar } from './TonightSlotsBar';
import { ScopeFilterBar } from './ScopeFilterBar';
import { ActivityCard } from './ActivityCard';
import { ActivityCardSkeleton } from './ActivityCardSkeleton';
import { TonightDashboardMap } from './TonightDashboardMap';
import {
  Button,
  SegmentedControl,
  Badge,
  EmptyState,
  SelectableItem,
} from '#shared/ui';
import {
  FeedViewMode,
  AuthPromptReason,
  ModalType,
  ScopeFilter,
  PlanScope,
  ToastVariant,
  SelectableItemVariant,
  ButtonVariant,
  ButtonSize,
  SegmentedControlRole,
  BadgeVariant,
  BadgeSize,
  SelectableItemRole,
  SegmentedControlSize,
} from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import { Moon, Plus, LayoutGrid, Map as MapIcon, Play, Clock, History, UserPlus, Sparkles } from 'lucide-react';

interface MainFeedProps {
  onReplayIntro?: () => void;
}

export function MainFeed({ onReplayIntro }: MainFeedProps) {
  const {
    activities,
    loading,
    mySlotsUsed,
    maxSlots,
    activeTonightDate,
  } = useActivities();
  const { scope, selectedCity, includePast, setIncludePast } = useFilters();
  const { openModal } = useModal();
  const { user } = useAuth();
  const { triggerToast } = useToast();
  const isGuest = !user;

  const [feedViewMode, setFeedViewMode] = useState<FeedViewMode>(FeedViewMode.GRID);

  const actionOpenSuggestions = () => {
    openModal(ModalType.SUGGESTIONS);
  };

  const actionOpenAuthCreate = () => {
    openModal(ModalType.AUTH, AuthPromptReason.CREATE);
  };

  const actionOpenAddActivity = () => {
    if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }
    openModal(ModalType.ADD_ACTIVITY, {
      scope: scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
    });
  };

  const actionToggleIncludePast = () => {
    setIncludePast(!includePast);
  };

  const actionChangeFeedViewMode = (val: FeedViewMode) => {
    setFeedViewMode(val);
  };

  const actionEmptyStateAdd = () => {
    if (isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
    } else if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
    } else {
      openModal(ModalType.ADD_ACTIVITY, {
        scope: scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      });
    }
  };

  const actionEmptyStateIdeas = () => {
    openModal(ModalType.SUGGESTIONS);
  };

  return (
    <div className="space-y-6">
      {/* Evening Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-gradient-to-b from-zinc-900/70 to-zinc-950/90 p-5 sm:p-7 backdrop-blur-sm shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={BadgeVariant.VIOLET}
                size={BadgeSize.SM}
                leftIcon={<Moon className="h-3.5 w-3.5 text-amber-400" />}
              >
                Tonight • {stringToDate(activeTonightDate, true).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </Badge>

              {onReplayIntro && (
                <Button
                  variant={ButtonVariant.OUTLINE}
                  size={ButtonSize.XS}
                  onClick={onReplayIntro}
                  className="text-zinc-300 hover:text-white"
                  title="View Intro Art Frames Again"
                  leftIcon={<Play className="h-3 w-3 text-violet-400 fill-violet-400" />}
                >
                  Watch Intro
                </Button>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl text-white">
              What are you doing tonight?
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
              Add up to 3 evening plans anonymously, explore what others are doing, and +1 the ideas that catch your vibe.
            </p>
          </div>

          {/* Quick Actions & Stats */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.MD}
              leftIcon={<Sparkles className="h-4 w-4 text-amber-400 shrink-0" />}
              onClick={actionOpenSuggestions}
              title="Browse curated & AI ideas for tonite"
              className="border-amber-500/30 bg-amber-500/10 !text-amber-300 hover:bg-amber-500/20"
            >
              Need Ideas?
            </Button>

            {isGuest ? (
              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.MD}
                disabled={mySlotsUsed >= maxSlots}
                leftIcon={<UserPlus className="h-4 w-4 text-black shrink-0" />}
                onClick={actionOpenAuthCreate}
                className="!bg-white !text-black hover:!bg-zinc-200"
              >
                Register to Add Plan
              </Button>
            ) : (
              <Button
                variant={ButtonVariant.PRIMARY}
                size={ButtonSize.MD}
                disabled={mySlotsUsed >= maxSlots}
                leftIcon={<Plus className="h-4 w-4 shrink-0" />}
                onClick={actionOpenAddActivity}
              >
                {mySlotsUsed >= maxSlots ? '3/3 Plans Locked In' : 'Add What You’re Doing'}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* 3 Activities per day Slot Bar */}
      <TonightSlotsBar />

      {/* Scope (City / Region / Worldwide) & Categories Filter */}
      <ScopeFilterBar />

      {/* Activities Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-zinc-100 sm:text-lg">
              {scope === ScopeFilter.HOME
                ? '🏡 At Home & Staying In Tonight'
                : scope === ScopeFilter.CITY
                ? `Happening in ${selectedCity.city}`
                : 'Worldwide Tonight Feed'}
            </h2>
            <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
              {activities.length} ideas
            </Badge>

            {/* 6:00 AM Cutoff indicator & archive toggle */}
            <div className="flex items-center gap-2 ml-1">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-900/90 border border-zinc-800 text-zinc-400"
                title="Tonight plans stay live until 6:00 AM the next morning, then automatically archive"
              >
                <Clock className="h-3 w-3 text-violet-400 shrink-0" />
                <span>Cutoff 6:00 AM</span>
              </span>

              <SelectableItem
                role={SelectableItemRole.BUTTON}
                variant={SelectableItemVariant.CHIP}
                isSelected={includePast}
                onClick={actionToggleIncludePast}
                icon={<History className="h-3 w-3 shrink-0" />}
                label={includePast ? 'Showing Past' : 'Include past night'}
                title={includePast ? 'Hide past archived plans' : 'Show past plans'}
                className="!rounded-full !py-0.5 !text-[11px]"
                accentColor="bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20"
              />
            </div>
          </div>

          {/* View Switcher: Cards vs Tonight Map */}
          <SegmentedControl<FeedViewMode>
            size={SegmentedControlSize.XS}
            value={feedViewMode}
            onChange={actionChangeFeedViewMode}
            role={SegmentedControlRole.TABLIST}
            aria-label="Feed display view"
            options={[
              {
                value: FeedViewMode.GRID,
                label: 'Cards',
                icon: <LayoutGrid className="w-3.5 h-3.5" />,
              },
              {
                value: FeedViewMode.MAP,
                label: 'Tonight Map',
                icon: <MapIcon className="w-3.5 h-3.5 text-amber-400" />,
              },
            ]}
          />
        </div>

        {feedViewMode === FeedViewMode.MAP ? (
          <TonightDashboardMap activities={activities} />
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <ActivityCardSkeleton key={i} />
            ))}
          </div>
        ) : activities.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activities.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Moon className="h-6 w-6 text-violet-400" />}
            title={
              scope === ScopeFilter.HOME
                ? 'No staying-in plans posted yet tonight'
                : `No plans posted yet for tonight in ${selectedCity.city}`
            }
            description={
              scope === ScopeFilter.HOME
                ? 'Be the first to share your cozy staying-in idea, movie marathon, or home feast!'
                : `Yesterday’s plans concluded at 6:00 AM sunrise. Be the first to share what you’re doing tonight in ${selectedCity.displayName}!`
            }
            action={{
              label: isGuest ? 'Register to Post Plan' : 'Post Tonight’s Plan',
              icon: <Plus className="h-3.5 w-3.5" />,
              onClick: actionEmptyStateAdd,
            }}
            secondaryAction={{
              label: 'Get Ideas',
              icon: <Sparkles className="h-3.5 w-3.5 text-amber-400" />,
              onClick: actionEmptyStateIdeas,
            }}
          />
        )}
      </section>
    </div>
  );
};
