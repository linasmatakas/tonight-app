import React, { useState } from 'react';
import { useActivities } from '../../../context/ActivitiesContext';
import { useFilters } from '../../../context/FilterContext';
import { useModal } from '../../../context/ModalContext';
import { useAuth } from '../../../context/AuthContext';
import { Header, TonightSlotsBar, ScopeFilterBar, NotificationPromptBanner, InAppNotificationToast, ModalContainer } from '../../layout';
import { ActivityCard } from './ActivityCard';
import { TonightDashboardMap } from '../places';
import { SuggestionsPanel } from '../suggestions';
import { Button, SegmentedControl, ActivityCardSkeleton, Badge, EmptyState } from '../../ui';
import { FeedViewMode, AuthPromptReason, ModalType, ScopeFilterEnum } from '../../../types';
import { Moon, Plus, Shield, LayoutGrid, Map as MapIcon, Play, Clock, History } from 'lucide-react';

interface MainFeedProps {
  onReplayIntro?: () => void;
}

export const MainFeed: React.FC<MainFeedProps> = ({ onReplayIntro }) => {
  const {
    activities,
    loading,
    mySlotsUsed,
    maxSlots,
  } = useActivities();
  const { scope, selectedCity, includePast, setIncludePast } = useFilters();
  const { openModal } = useModal();
  const { user } = useAuth();

  const [feedViewMode, setFeedViewMode] = useState<FeedViewMode>(FeedViewMode.GRID);

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-zinc-950 text-zinc-100 selection:bg-violet-500 selection:text-white">
      {/* Background Nocturnal Atmosphere Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/10 blur-[130px] rounded-full" />
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-10 right-[-100px] w-[600px] h-[600px] bg-amber-500/5 blur-[140px] rounded-full" />
      </div>

      <Header />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        {/* Evening Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950/80 p-5 sm:p-7 backdrop-blur-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="violet"
                  size="sm"
                  leftIcon={<Moon className="h-3.5 w-3.5 text-amber-400" />}
                >
                  Tonight • {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </Badge>

                {onReplayIntro && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={onReplayIntro}
                    className="!rounded-full text-zinc-300 hover:border-violet-500/50 hover:text-white"
                    title="View Intro Art Frames Again"
                    leftIcon={<Play className="h-3 w-3 text-violet-400 fill-violet-400" />}
                  >
                    Watch Intro
                  </Button>
                )}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
                What are you doing tonight?
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
                Add up to 3 evening plans anonymously, explore what others are doing, and +1 the ideas that catch your vibe.
              </p>
            </div>

            {/* Quick Actions & Stats */}
            <div className="flex items-center gap-3">
              <Button
                variant="gradient"
                size="lg"
                onClick={() => {
                  if (user?.isGuest) {
                    openModal(ModalType.AUTH, AuthPromptReason.CREATE);
                  } else {
                    openModal(ModalType.ADD_ACTIVITY);
                  }
                }}
                disabled={mySlotsUsed >= maxSlots}
                leftIcon={<Plus className="h-4 w-4" />}
                className="shadow-lg shadow-violet-600/30"
              >
                {mySlotsUsed >= maxSlots
                  ? '3/3 Plans Locked In'
                  : user?.isGuest
                  ? 'Register to Add Plan'
                  : 'Add What You’re Doing'}
              </Button>
            </div>
          </div>
        </div>

        {/* 3 Activities per day Slot Bar */}
        <TonightSlotsBar />

        {/* Push Notification Suggestion Callout Banner */}
        <NotificationPromptBanner />

        {/* Scope (City / Region / Worldwide) & Categories Filter */}
        <ScopeFilterBar />

        {/* Activities Feed */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-zinc-100 sm:text-lg">
                {scope === ScopeFilterEnum.HOME
                  ? '🏡 At Home & Staying In Tonight'
                  : scope === ScopeFilterEnum.CITY
                  ? `Happening in ${selectedCity.city}`
                  : 'Worldwide Tonight Feed'}
              </h2>
              <Badge variant="default" size="xs">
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

                <button
                  type="button"
                  onClick={() => setIncludePast(!includePast)}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer border ${
                    includePast
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                      : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                  title={includePast ? 'Hide past archived plans' : 'Show past plans'}
                >
                  <History className="h-3 w-3 shrink-0" />
                  <span>{includePast ? 'Showing Past' : 'Include past night'}</span>
                </button>
              </div>
            </div>

            {/* View Switcher: Cards vs Tonight Map */}
            <SegmentedControl<FeedViewMode>
              size="xs"
              value={feedViewMode}
              onChange={(val) => setFeedViewMode(val)}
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
                scope === ScopeFilterEnum.HOME
                  ? 'No staying-in plans posted yet tonight'
                  : `No plans posted yet for tonight in ${selectedCity.city}`
              }
              description={
                scope === ScopeFilterEnum.HOME
                  ? 'Be the first to share your cozy staying-in idea, movie marathon, or home feast!'
                  : `Yesterday’s plans concluded at 6:00 AM sunrise. Be the first to share what you’re doing tonight in ${selectedCity.displayName}!`
              }
              action={{
                label: user?.isGuest ? 'Register to Post Plan' : 'Post Tonight’s Plan',
                icon: <Plus className="h-3.5 w-3.5" />,
                onClick: () => {
                  if (user?.isGuest) {
                    openModal(ModalType.AUTH, AuthPromptReason.CREATE);
                  } else {
                    openModal(ModalType.ADD_ACTIVITY);
                  }
                },
              }}
            />
          )}
        </section>

        {/* Suggestions & Inspiration Panel (Places, Movies, Experiences) */}
        <SuggestionsPanel />

        {/* Footer info */}
        <footer className="pt-6 pb-12 border-t border-zinc-900 text-center text-xs text-zinc-500 space-y-2">
          <div className="flex items-center justify-center gap-4 text-zinc-400">
            <span className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-violet-400" />
              100% Anonymous Sharing
            </span>
            <span>•</span>
            <span>3 Activities Daily Limit</span>
            <span>•</span>
            <span>Local & Global Trending</span>
          </div>
          <p>© {new Date().getFullYear()} tonight — What's the move tonight?</p>
        </footer>
      </div>

      {/* Modals & Overlays */}
      <ModalContainer />
      <InAppNotificationToast />
    </main>
  );
};

