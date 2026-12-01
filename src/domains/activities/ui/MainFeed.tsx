import React, { Suspense } from 'react';
import { Outlet, useRouteContext } from '@tanstack/react-router';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { useActivitiesFeedView } from './useActivityActions';
import { TonightSlotsBar } from './TonightSlotsBar';
import { ScopeFilterBar } from './ScopeFilterBar';
import { ActivityCard } from './ActivityCard';
import { ActivityCardSkeleton } from './ActivityCardSkeleton';
import {
  Button,
  Card,
  Badge,
  EmptyState,
  Skeleton,
  Stack,
  Row,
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
  ButtonVariant,
  ButtonSize,
  CardVariant,
  BadgeVariant,
  BadgeSize,
  IconSize,
  IconTone,
} from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import { AlertTriangle, Moon, Plus, Play, RotateCcw, UserPlus, Sparkles } from 'lucide-react';

interface MainFeedProps {
  onReplayIntro?: () => void;
}

export function MainFeed({ onReplayIntro: onReplayIntroProp }: MainFeedProps = {}) {
  const routeContext = useRouteContext({
    strict: false,
  });
  const onReplayIntro = onReplayIntroProp ?? routeContext.onReplayIntro;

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
      {/* Evening Hero Banner */}
      <Card variant={CardVariant.SUBTLE} className="p-5 sm:p-7 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <Stack xs>
            <Row wrap sm>
              <Badge
                variant={BadgeVariant.ACCENT}
                size={BadgeSize.SM}
                leftIcon={<Icon icon={Moon} size={IconSize.SM} tone={IconTone.WARNING} />}
              >
                Tonight • {stringToDate(activeTonightDate, true).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </Badge>

              {onReplayIntro && (
                <Button
                  variant={ButtonVariant.SECONDARY}
                  size={ButtonSize.XS}
                  onClick={onReplayIntro}
                  title="View Intro Art Frames Again"
                  leftIcon={<Icon icon={Play} size={IconSize.XS} tone={IconTone.ACCENT} className="fill-accent-content" />}
                >
                  Watch Intro
                </Button>
              )}
            </Row>
            <h1 className="text-display font-bold tracking-tight sm:text-hero text-content-primary">
              What are you doing tonight?
            </h1>
            <p className="text-body-small sm:text-body text-content-muted max-w-xl">
              Add up to 3 evening plans anonymously, explore what others are doing, and +1 the ideas that catch your vibe.
            </p>
          </Stack>

          {/* Quick Actions & Stats */}
          <Row wrap sm>
            {isGuest ? (
              <Button
                variant={ButtonVariant.PRIMARY}
                size={ButtonSize.MD}
                disabled={mySlotsUsed >= maxSlots}
                leftIcon={<Icon icon={UserPlus} size={IconSize.MD} />}
                onClick={actionOpenAuthCreate}
              >
                Register to Add Plan
              </Button>
            ) : (
              <Button
                variant={ButtonVariant.PRIMARY}
                size={ButtonSize.MD}
                disabled={mySlotsUsed >= maxSlots}
                leftIcon={<Icon icon={Plus} size={IconSize.MD} />}
                onClick={actionOpenAddActivity}
              >
                {mySlotsUsed >= maxSlots ? '3/3 Plans Locked In' : 'Add What You’re Doing'}
              </Button>
            )}
          </Row>
        </div>
      </Card>

      {/* 3 Activities per day Slot Bar */}
      <TonightSlotsBar />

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
