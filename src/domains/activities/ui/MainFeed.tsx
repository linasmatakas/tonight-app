import React, { Suspense, useCallback, useState } from 'react';
import { Outlet } from '@tanstack/react-router';
import { AlertTriangle, Compass, MoonStar, RotateCcw } from 'lucide-react';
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
  SlotAvailabilityStatus,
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
    feedContextKey,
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
  const { resolveAvailableSlot } = useTonightItinerary();
  const { scope, view } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const openModal = useModal((s) => s.openModal);
  const user = useAuth((s) => s.user);
  const triggerToast = useToast((s) => s.triggerToast);
  const [mapTotalCount, setMapTotalCount] = useState<number | undefined>(undefined);
  const actionMapTotalCountChange = useCallback((count: number) => {
    setMapTotalCount(count);
  }, []);
  const isGuest = !user;

  const actionWaveRevealError = useCallback(
    (message: string) => {
      triggerToast('Couldn’t load next wave', message, ToastVariant.ERROR);
    },
    [triggerToast],
  );

  const {
    visibleWaves,
    visibleWavesCount,
    visibleLoadedCount,
    animateFromWaveIndex,
    hasMoreWaves,
    isWaveExpanding,
    isLoadingNextWave,
    revealError,
    prefetchNextWave: actionPrefetchNextWave,
    revealNextWave: actionLoadNextWave,
    markWaveSettled: actionWaveSettled,
  } = useFeedWaveReveal({
    activities,
    pageSize,
    contextKey: feedContextKey,
    isGridView: view === FeedViewMode.GRID,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPageError,
    fetchNextPage,
    onRevealError: actionWaveRevealError,
  });

  const actionRetryFeed = () => {
    void refetch();
  };

  const actionOpenAddActivity = async () => {
    const continueOpenAddActivity = async () => {
      const slotRes = await resolveAvailableSlot();
      if (slotRes.status === SlotAvailabilityStatus.FULL) {
        triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
        return;
      }
      if (slotRes.status === SlotAvailabilityStatus.ERROR) {
        triggerToast('Couldn’t verify tonight slots', slotRes.error, ToastVariant.ERROR);
        return;
      }

      const planScope = scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY;
      openModal(ModalType.ADD_ACTIVITY, { scope: planScope, slot: slotRes.slot });
    };

    if (!useAuth.getState().user) {
      await useModal.getState().openAuthGate(AuthPromptReason.CREATE, {
        afterAuth: continueOpenAddActivity,
      });
      return;
    }

    await continueOpenAddActivity();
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
            <ScopeFilterBar activitiesCount={view === FeedViewMode.MAP ? (mapTotalCount ?? totalCount) : totalCount} />

            {view === FeedViewMode.MAP ? (
              <Suspense fallback={<Skeleton className="h-[480px] sm:h-[540px] w-full rounded-surface" />}>
                <TonightDashboardMap onTotalCountChange={actionMapTotalCountChange} />
              </Suspense>
            ) : loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 sm:gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <ActivityCardSkeleton key={i} />
                ))}
              </div>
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
            ) : activities.length > 0 ? (
              <FeedWaveList
                waves={visibleWaves}
                feedKey={feedContextKey}
                pageSize={pageSize}
                totalCount={totalCount}
                animateFromWaveIndex={animateFromWaveIndex}
                onWaveSettled={actionWaveSettled}
              />
            ) : (
              <EmptyState
                icon={<Icon icon={Compass} size={IconSize.XL} tone={IconTone.ACCENT} />}
                title={
                  scope === ScopeFilter.HOME
                    ? 'No staying-in plans posted yet tonight'
                    : scope === ScopeFilter.WORLDWIDE
                      ? 'No plans posted yet tonight'
                      : `No plans posted yet for tonight in ${selectedCity?.city ?? 'your city'}`
                }
                description={
                  scope === ScopeFilter.HOME
                    ? 'Be the first to share your cozy staying-in idea, movie marathon, or home feast!'
                    : scope === ScopeFilter.WORLDWIDE
                      ? 'Yesterday’s plans concluded at 6:00 AM sunrise. Be the first to share what you’re doing tonight!'
                      : `Yesterday’s plans concluded at 6:00 AM sunrise. Be the first to share what you’re doing tonight in ${selectedCity?.displayName ?? 'your city'}!`
                }
                action={{
                  label: isGuest ? 'Sign In to Post Plan' : 'Post Tonight’s Plan',
                  icon: <Icon icon={MoonStar} size={IconSize.SM} />,
                  onClick: actionOpenAddActivity,
                }}
              />
            )}
          </Stack>
        </section>

        <Outlet />
      </Stack>

      {showWaveDock && (
        <FeedWaveDock
          key={feedContextKey}
          loadedCount={visibleLoadedCount}
          totalCount={totalCount}
          loadedWavesCount={visibleWavesCount}
          hasNextPage={hasMoreWaves}
          isFetchingNextPage={isLoadingNextWave}
          isWaveExpanding={isWaveExpanding}
          fetchNextPageError={revealError}
          onLoadNextWave={actionLoadNextWave}
          onPrefetchNextWave={actionPrefetchNextWave}
        />
      )}

      {view === FeedViewMode.GRID && <BackToTopButton />}
    </div>
  );
}
