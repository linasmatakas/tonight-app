import React, { Suspense } from 'react';
import { Outlet } from '@tanstack/react-router';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { useActivitiesFeedView } from './useActivityActions';
import { TonightItineraryHero } from './TonightItineraryHero';
import { ScopeFilterBar } from './ScopeFilterBar';
import { ActivityCard } from './ActivityCard';
import { ActivityCardSkeleton } from './ActivityCardSkeleton';
import {
  EmptyState,
  Skeleton,
  Stack,
  Icon,
} from '#shared/ui';

const TonightDashboardMap = React.lazy(() =>
  import('./TonightDashboardMap').then((m) => ({ default: m.TonightDashboardMap }))
);
import {
  FeedViewMode,
  AuthPromptReason,
  ModalType,
  ScopeFilter,
  PlanScope,
  ToastVariant,
  IconSize,
  IconTone,
} from '#shared/types';
import { AlertTriangle, Moon, Plus, RotateCcw, Sparkles } from 'lucide-react';

export function MainFeed() {
  const { activities, loading, loadError, refetch, activeTonightDate } = useActivitiesFeedView();
  const { mySlotsUsed, maxSlots } = useTonightItinerary();
  const { scope, view } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const openModal = useModal((s) => s.openModal);
  const user = useAuth((s) => s.user);
  const triggerToast = useToast((s) => s.triggerToast);
  const isGuest = !user;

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

  return (
    <Stack section>
      {/* Unified Tonight Itinerary & Hero Section */}
      <TonightItineraryHero activeTonightDate={activeTonightDate} />

      {/* Unified Filters & Activities Feed */}
      <section>
        <Stack lg>
          <ScopeFilterBar activitiesCount={activities.length} />

          {view === FeedViewMode.MAP ? (
            <Suspense fallback={<Skeleton className="h-[480px] sm:h-[540px] w-full rounded-surface" />}>
              <TonightDashboardMap activities={activities} />
            </Suspense>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                label: 'Try Again',
                icon: <Icon icon={RotateCcw} size={IconSize.SM} />,
                onClick: actionRetryFeed,
              }}
            />
          ) : activities.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activities.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Icon icon={Moon} size={IconSize.XL} tone={IconTone.ACCENT} />}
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
  );
}
