import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, RotateCcw } from 'lucide-react';
import { useModal, useToast, useViewport } from '#shared/store/ui';
import { requireAuth, useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { useDeletingActivityIds, useTonightItinerary } from '../store/useTonightItinerary';
import { useActivityActions } from './useActivityActions';
import {
  AuthPromptReason,
  ModalType,
  PlanScope,
  ScopeFilter,
  SlotAvailabilityStatus,
  ToastVariant,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  CardVariant,
  IconSize,
  IconTone,
  NoticeVariant,
} from '#shared/types';
import { resolveActivityLocationDisplay } from '#shared/utils/activity';
import { ANIMATION_DURATION, ANIMATION_EASING } from '#shared/utils/animations';
import { stringToDate } from '#shared/utils/date';
import { hasValidCoordinates } from '#shared/utils/geo';
import { Badge, Button, Card, Notice, Skeleton, Stack, Row, Icon } from '#shared/ui';
import { HexItineraryMinimap } from './HexItineraryMinimap';
import { EmptySlotCard, FilledSlotCard } from './TonightSlotCard';

const SLOT_TRANSITION = {
  duration: ANIMATION_DURATION.OVERLAY,
  ease: ANIMATION_EASING.DECELERATE,
};

const NEW_SLOT_ENTER_DELAY = 0.18;
const SLIDE_OFFSET_FORWARD = 'calc(-100% - 0.75rem)';
const SLIDE_OFFSET_BACKWARD = 'calc(100% + 0.75rem)';

enum MoveDirection {
  PREVIOUS = 'previous',
  NEXT = 'next',
}

enum MoveAxis {
  X = 'x',
  Y = 'y',
}

interface LastSlotMove {
  movedId: number;
  swappedId?: number;
  fromSlot: number;
  toSlot: number;
  delta: number;
  axis: MoveAxis;
}

interface SlotCardAnimationContext {
  slideFromX?: string;
  slideFromY?: string;
  isMoveExit: boolean;
  skipEnter: boolean;
}

function resolveSlotEnterTransition(ctx: SlotCardAnimationContext) {
  if (ctx.slideFromX || ctx.slideFromY) {
    return SLOT_TRANSITION;
  }
  if (ctx.skipEnter) {
    return { duration: 0 };
  }
  return { ...SLOT_TRANSITION, delay: NEW_SLOT_ENTER_DELAY };
}

function resolveSlotSlideOffset(
  activityId: number | undefined,
  lastMove: LastSlotMove | undefined,
): string | undefined {
  if (activityId === undefined || !lastMove) {
    return undefined;
  }
  if (activityId === lastMove.movedId) {
    return lastMove.delta > 0 ? SLIDE_OFFSET_FORWARD : SLIDE_OFFSET_BACKWARD;
  }
  if (activityId === lastMove.swappedId) {
    return lastMove.delta > 0 ? SLIDE_OFFSET_BACKWARD : SLIDE_OFFSET_FORWARD;
  }
  return undefined;
}

const slotCardVariants = {
  initial: (ctx: SlotCardAnimationContext) => {
    if (ctx.slideFromX || ctx.slideFromY) {
      return {
        opacity: 1,
        scale: 1,
        x: ctx.slideFromX ?? 0,
        y: ctx.slideFromY ?? 0,
      };
    }
    if (ctx.skipEnter) {
      return { opacity: 1, scale: 1, x: 0, y: 0 };
    }
    return { opacity: 0, scale: 1.06, x: 0, y: 0 };
  },
  animate: (ctx: SlotCardAnimationContext) => ({
    opacity: 1,
    scale: 1,
    x: 0,
    y: 0,
    transition: resolveSlotEnterTransition(ctx),
  }),
  exit: (ctx: SlotCardAnimationContext) =>
    ctx.isMoveExit
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, scale: 0.92, transition: SLOT_TRANSITION },
};

interface TonightItineraryHeroProps {
  activeTonightDate: string;
}

export function TonightItineraryHero({ activeTonightDate }: TonightItineraryHeroProps) {
  const { slotActivities, loading, isFetching, mySlotsUsed, maxSlots, loadError, refetch, resolveAvailableSlot } =
    useTonightItinerary();
  const deletingActivityIds = useDeletingActivityIds();
  const { runDeleteActivity, runMoveSlot, isMovingSlot } = useActivityActions();
  const { scope } = useFeedFilters();
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const openModal = useModal((s) => s.openModal);
  const triggerToast = useToast((s) => s.triggerToast);
  const user = useAuth((s) => s.user);
  const isGuest = !user;

  const pinnedStops = useMemo(
    () =>
      slotActivities
        .map((activity, idx) =>
          activity && hasValidCoordinates(activity)
            ? { slot: idx + 1, lat: activity.lat, lng: activity.lng, title: activity.title }
            : undefined,
        )
        .filter((stop): stop is NonNullable<typeof stop> => stop !== undefined),
    [slotActivities],
  );

  const slots = Array.from({ length: maxSlots }, (_, i) => i);
  const [lastMove, setLastMove] = useState<LastSlotMove | undefined>(undefined);
  const [hasHydrated, setHasHydrated] = useState(!loading);
  const pendingFocusRef = useRef<{ activityId: number; direction: MoveDirection } | undefined>(undefined);
  const moveButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setHasHydrated(!loading);
  }, [loading]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (pending) {
      pendingFocusRef.current = undefined;
      const primary = moveButtonRefs.current[`${pending.activityId}-${pending.direction}`];
      const fallbackDir = pending.direction === MoveDirection.PREVIOUS ? MoveDirection.NEXT : MoveDirection.PREVIOUS;
      const fallback = moveButtonRefs.current[`${pending.activityId}-${fallbackDir}`];
      if (primary && !primary.disabled) {
        primary.focus();
      } else if (fallback && !fallback.disabled) {
        fallback.focus();
      }
    }
  }, [slotActivities]);

  const setMoveButtonRef = (activityId: number, direction: MoveDirection) => (el: HTMLButtonElement | null) => {
    const key = `${activityId}-${direction}`;
    if (el) {
      moveButtonRefs.current[key] = el;
    } else {
      delete moveButtonRefs.current[key];
    }
  };

  const actionOpenVenueMap = (activity: NonNullable<(typeof slotActivities)[number]>) => () => {
    const locationDisplay = resolveActivityLocationDisplay(activity);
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
      canPlanHere: mySlotsUsed < maxSlots,
      resolveAvailableSlot: () => resolveAvailableSlot(),
    });
  };

  const actionEditSlotActivity = (activity: NonNullable<(typeof slotActivities)[number]>, slotNumber: number) => () => {
    openModal(ModalType.ADD_ACTIVITY, {
      editActivity: activity,
      slot: slotNumber,
    });
  };

  const actionDeleteSlotActivity = (activityId: number) => async () => {
    setLastMove(undefined);
    pendingFocusRef.current = undefined;
    await runDeleteActivity(activityId);
  };

  const actionMoveSlot = (fromSlot: number, toSlot: number) => async () => {
    if (isMovingSlot) {
      return;
    }
    const moved = slotActivities[fromSlot - 1];
    if (moved) {
      const swapped = slotActivities[toSlot - 1];
      const delta = toSlot - fromSlot;
      const isStacked = useViewport.getState().isMobile;
      setLastMove({
        movedId: moved.id,
        swappedId: swapped?.id,
        fromSlot,
        toSlot,
        delta,
        axis: isStacked ? MoveAxis.Y : MoveAxis.X,
      });
      pendingFocusRef.current = {
        activityId: moved.id,
        direction: delta > 0 ? MoveDirection.NEXT : MoveDirection.PREVIOUS,
      };
    }
    await runMoveSlot(fromSlot, toSlot);
    setLastMove(undefined);
  };

  const actionRetryItinerary = () => {
    void refetch();
  };

  const actionClickEmptySlot = (slotNumber: number) => async () => {
    if (!(await requireAuth(AuthPromptReason.CREATE))) {
      return;
    }

    const slotRes = await resolveAvailableSlot(slotNumber);
    if (slotRes.status === SlotAvailabilityStatus.FULL) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }
    if (slotRes.status === SlotAvailabilityStatus.ERROR) {
      triggerToast('Couldn’t verify tonight slots', slotRes.error, ToastVariant.ERROR);
      return;
    }

    const planScope = scope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY;
    openModal(ModalType.ADD_ACTIVITY, {
      scope: planScope,
      slot: slotRes.slot,
    });
  };

  const renderSlotsGrid = (): React.ReactNode => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-busy="true" aria-label="Loading tonight itinerary">
          {slots.map((index) => (
            <Card key={index} compact className="min-h-[125px]">
              <Stack md between className="h-full">
                <Stack sm>
                  <Row between>
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Row xs>
                      <Skeleton className="h-6 w-6 rounded-compact" />
                      <Skeleton className="h-6 w-6 rounded-compact" />
                    </Row>
                  </Row>
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3.5 w-3/5" />
                </Stack>
                <Row between>
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-5 w-14" />
                </Row>
              </Stack>
            </Card>
          ))}
        </div>
      );
    }

    if (loadError) {
      return (
        <Notice variant={NoticeVariant.DANGER} title="Couldn’t load your tonight itinerary">
          <Row between wrap sm>
            <span>{loadError}</span>
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.XS}
              isLoading={isFetching}
              leftIcon={<Icon icon={RotateCcw} size={IconSize.XS} />}
              onClick={actionRetryItinerary}
            >
              {isFetching ? 'Retrying...' : 'Retry'}
            </Button>
          </Row>
        </Notice>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {slots.map((index) => {
          const activity = slotActivities[index];
          const slotNumber = index + 1;
          const slideOffset = resolveSlotSlideOffset(activity?.id, lastMove);
          const animationContext: SlotCardAnimationContext = {
            slideFromX: lastMove?.axis === MoveAxis.X ? slideOffset : undefined,
            slideFromY: lastMove?.axis === MoveAxis.Y ? slideOffset : undefined,
            isMoveExit: Boolean(lastMove && (lastMove.fromSlot === slotNumber || lastMove.toSlot === slotNumber)),
            skipEnter: !hasHydrated,
          };

          return (
            <div key={slotNumber} className="relative min-h-[125px]">
              <EmptySlotCard
                isGuest={isGuest}
                isOccupied={Boolean(activity)}
                onClick={actionClickEmptySlot(slotNumber)}
              />

              <AnimatePresence mode="popLayout" initial={false} custom={animationContext}>
                {activity && (
                  <motion.div
                    key={activity.id}
                    custom={animationContext}
                    variants={slotCardVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="relative z-10 h-full"
                  >
                    <FilledSlotCard
                      activity={activity}
                      currentLocation={user?.location}
                      canMovePrevious={index > 0}
                      canMoveNext={index < maxSlots - 1}
                      isMovingSlot={isMovingSlot}
                      isDeleting={deletingActivityIds.has(activity.id)}
                      previousButtonRef={setMoveButtonRef(activity.id, MoveDirection.PREVIOUS)}
                      nextButtonRef={setMoveButtonRef(activity.id, MoveDirection.NEXT)}
                      onMovePrevious={actionMoveSlot(slotNumber, slotNumber - 1)}
                      onMoveNext={actionMoveSlot(slotNumber, slotNumber + 1)}
                      onOpenVenueMap={actionOpenVenueMap(activity)}
                      onEdit={actionEditSlotActivity(activity, slotNumber)}
                      onDelete={actionDeleteSlotActivity(activity.id)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Card
      variant={CardVariant.SUBTLE}
      className="rounded-t-none border-t-0 border-transparent p-5 sm:p-7 neon-border-dual"
    >
      <Stack lg>
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <Stack md className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="font-display text-display font-bold tracking-tight sm:text-hero text-content-primary neon-text-accent">
                Your Tonight Itinerary
              </h1>
              <Badge
                variant={BadgeVariant.ACCENT}
                size={BadgeSize.SM}
                compact
                leftIcon={<Icon icon={Calendar} size={IconSize.SM} tone={IconTone.ACCENT} />}
                className="neon-glow-dual border-accent-fill uppercase tracking-wider"
              >
                <span>Tonight •</span>{' '}
                <span className="text-accent-secondary-content neon-text-secondary">
                  {stringToDate(activeTonightDate, true).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </Badge>
            </div>
            <p className="text-body-small sm:text-body text-content-muted max-w-xl">
              Line up to 3 evening plans, explore what’s happening, and +1 ideas that catch your vibe.
            </p>
          </Stack>
          <HexItineraryMinimap pinnedStops={pinnedStops} selectedCity={selectedCity} />
        </div>

        {/* 3 Slots Grid */}
        {renderSlotsGrid()}
      </Stack>
    </Card>
  );
}
