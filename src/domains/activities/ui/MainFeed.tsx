import React, { Suspense } from 'react';
import { Outlet } from '@tanstack/react-router';
import { AlertTriangle, Compass, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { EmptyState, Icon, Skeleton, Stack } from '#shared/ui';
import {
  AuthPromptReason,
  FeedViewMode,
  IconSize,
  IconTone,
  ModalType,
  PlanScope,
  ScopeFilter,
  ToastVariant,
} from '#shared/types';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { useFeedWaveReveal } from '../state/useFeedWaveReveal';
import { useFeedFilters } from './useFeedFilters';
import { useActivitiesFeedView } from './useActivityActions';
import { TonightItineraryHero } from './TonightItineraryHero';
import { ScopeFilterBar } from './ScopeFilterBar';
import { ActivityCardSkeleton } from './ActivityCardSkeleton';
import { FeedWaveList } from './FeedWaveList';
import { FeedWaveDock } from './FeedWaveDock';
import { BackToTopButton } from './BackToTopButton';

const TonightDashboardMap = React.lazy(() =>
  import('./TonightDashboardMap').then((m) => ({ default: m.TonightDashboardMap })),
);

export function MainFeed() {
  const {
    activities,
    totalCount,
    pageSize,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    fetchNextPageError,
    loading,
    isFetching,
    loadError,
    refetch,
    activeTonightDate,
  } = useActivitiesFeedView();
  const { mySlotsUsed, maxSlots } = useTonightItinerary();
  const { scope, view, category, sort, q, past } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const feedDockKey = `${scope}:${selectedCity.city}:${category}:${sort}:${q}:${Boolean(past)}`;
  const gridContextKey = `${feedDockKey}:${view}:${pageSize}`;
  const openModal = useModal((s) => s.openModal);
  const user = useAuth((s) => s.user);
  const triggerToast = useToast((s) => s.triggerToast);
  const isGuest = !user;

  const {
    visibleWaves,
    visibleWavesCount,
    visibleLoadedCount,
    animateFromWaveIndex,
    hasMoreWaves,
    isLoadingNextWave,
    revealError,
    prefetchNextWave: actionPrefetchNextWave,
    revealNextWave: actionLoadNextWave,
  } = useFeedWaveReveal({
    activities,
    pageSize,
    contextKey: gridContextKey,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPageError,
    fetchNextPage,
  });

  const actionOpenSuggestions = () => {
    openModal(ModalType.SUGGESTIONS, { initialScope: scope });
  };

  const actionOpenAuthCreate = () => {
    openModal(ModalType.AUTH, AuthPromptReason.CREATE);
  };

  const actionRetryFeed = () => {
    void refetch();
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

  const showWaveDock = view === FeedViewMode.GRID && !loading && !loadError && activities.length > 0;

  return (
    <div className="flex flex-1 flex-col justify-between gap-section">
      <Stack section>
        {/* Unified Tonight Itinerary & Hero Section */}
        <TonightItineraryHero activeTonightDate={activeTonightDate} />

        {/* Unified Filters & Activities Feed */}
        <section>
          <Stack lg>
            <ScopeFilterBar activitiesCount={totalCount} />

            {loading ? (
              view === FeedViewMode.MAP ? (
                <Skeleton className="h-[480px] sm:h-[540px] w-full rounded-surface" />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 sm:gap-5">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <ActivityCardSkeleton key={i} />
                  ))}
                </div>
              )
            ) : loadError ? (
              <EmptyState
                icon={<Icon icon={AlertTriangle} size={IconSize.XL} tone={IconTone.DANGER} />}
                title="Couldn’t load tonight’s plans"
                description={loadError}
                action={{
                  label: isFetching ? 'Retrying...' : 'Try Again',
                  icon: <Icon icon={RotateCcw} size={IconSize.SM} />,
                  onClick: actionRetryFeed,
                  isLoading: isFetching,
                }}
              />
            ) : view === FeedViewMode.MAP ? (
              <Suspense fallback={<Skeleton className="h-[480px] sm:h-[540px] w-full rounded-surface" />}>
                <TonightDashboardMap activities={activities} />
              </Suspense>
            ) : activities.length > 0 ? (
              <FeedWaveList
                waves={visibleWaves}
                feedKey={feedDockKey}
                pageSize={pageSize}
                totalCount={totalCount}
                animateFromWaveIndex={animateFromWaveIndex}
              />
            ) : (
              <EmptyState
                icon={<Icon icon={Compass} size={IconSize.XL} tone={IconTone.ACCENT} />}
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
                  icon: <Icon icon={Plus} size={IconSize.SM} />,
                  onClick: isGuest ? actionOpenAuthCreate : actionOpenAddActivity,
                }}
                secondaryAction={{
                  label: 'Get Ideas',
                  icon: <Icon icon={Sparkles} size={IconSize.SM} tone={IconTone.WARNING} />,
                  onClick: actionOpenSuggestions,
                }}
              />
            )}
          </Stack>
        </section>

        <Outlet />
      </Stack>

      {showWaveDock && (
        <FeedWaveDock
          key={feedDockKey}
          loadedCount={visibleLoadedCount}
          totalCount={totalCount}
          loadedWavesCount={visibleWavesCount}
          hasNextPage={hasMoreWaves}
          isFetchingNextPage={isLoadingNextWave}
          fetchNextPageError={revealError}
          onLoadNextWave={actionLoadNextWave}
          onPrefetchNextWave={actionPrefetchNextWave}
        />
      )}

      {view === FeedViewMode.GRID && <BackToTopButton />}
    </div>
  );
}
