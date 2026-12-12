import React, { useMemo } from 'react';
import { Divider } from '#shared/ui';
import { Activity, DividerTone, PlusOneAction, type FeedWaveMilestone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { useAuth } from '#domains/auth';
import { useTonightItinerary } from '../store/useTonightItinerary';
import {
  buildTonightItineraryLookup,
  isActivityInTonightItinerary,
  type TonightItineraryLookup,
} from '../utils/itinerarySlots';
import { FEED_WAVE_TIMING, resolveWaveMilestone } from '../utils/feedWaveConfig';
import { ActivityCard } from './ActivityCard';
import { useActivityActions } from './useActivityActions';
import { useWaveExpand } from './useWaveExpand';

interface FeedWaveRowGroupProps {
  items: Activity[];
  animateExpand: boolean;
  milestoneBefore?: FeedWaveMilestone;
  onSettled?: () => void;
  itineraryLookup: TonightItineraryLookup;
  canPlanMore: boolean;
  isAuthenticated: boolean;
  onTogglePlusOne: (id: number, action: PlusOneAction) => Promise<unknown>;
}

/**
 * Expands newly appended feed waves with a fast `grid-template-rows: 0fr -> 1fr`
 * transition so any leading milestone divider, cassette, and footer glide smoothly together.
 */
function FeedWaveRowGroup({
  items,
  animateExpand,
  milestoneBefore,
  onSettled,
  itineraryLookup,
  canPlanMore,
  isAuthenticated,
  onTogglePlusOne,
}: FeedWaveRowGroupProps) {
  const { expanded, settled, listenTransitionEnd } = useWaveExpand(animateExpand, onSettled);

  return (
    <div
      onTransitionEnd={listenTransitionEnd}
      className={cn(
        'grid transition-[grid-template-rows] duration-panel ease-decelerate motion-reduce:transition-none',
        expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
      )}
    >
      <div className={cn('min-h-0', settled ? 'overflow-visible' : 'overflow-hidden')}>
        {milestoneBefore && (
          <Divider
            tone={DividerTone.DEFAULT}
            aria-label={`Seen ${milestoneBefore.seenCount} of ${milestoneBefore.totalCount} plans`}
            className="mb-4 mt-1 animate-feed-card-enter motion-reduce:animate-none"
            label={
              <span className="font-display text-micro uppercase tracking-widest text-content-muted tabular-nums">
                Seen {milestoneBefore.seenCount} of {milestoneBefore.totalCount}
              </span>
            }
          />
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 sm:gap-5">
          {items.map((activity, idx) => (
            <div
              key={activity.id}
              className="grid min-w-0 animate-feed-card-enter motion-reduce:animate-none"
              style={{ animationDelay: `${idx * FEED_WAVE_TIMING.CARD_STAGGER_STEP_MS}ms` }}
            >
              <ActivityCard
                activity={activity}
                isDoingThis={isActivityInTonightItinerary(activity, itineraryLookup)}
                canPlanMore={canPlanMore}
                isAuthenticated={isAuthenticated}
                onTogglePlusOne={onTogglePlusOne}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface FeedWaveListProps {
  waves: Activity[][];
  feedKey: string;
  pageSize: number;
  totalCount: number;
  animateFromWaveIndex: number;
  onWaveSettled?: () => void;
}

export const FeedWaveList = React.memo(function FeedWaveList({
  waves,
  feedKey,
  pageSize,
  totalCount,
  animateFromWaveIndex,
  onWaveSettled,
}: FeedWaveListProps) {
  const { myTonightActivities, mySlotsRemaining } = useTonightItinerary();
  const { runTogglePlusOne: actionTogglePlusOne } = useActivityActions();
  const isAuthenticated = useAuth((s) => Boolean(s.user));
  const itineraryLookup = useMemo(() => buildTonightItineraryLookup(myTonightActivities), [myTonightActivities]);
  const canPlanMore = mySlotsRemaining > 0;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {waves.map((waveItems, waveIndex) => {
        const animateExpand = waveIndex >= animateFromWaveIndex;
        const isLastWave = waveIndex === waves.length - 1;
        return (
          <FeedWaveRowGroup
            key={`${feedKey}:wave-${waveIndex}`}
            items={waveItems}
            animateExpand={animateExpand}
            milestoneBefore={resolveWaveMilestone(waveIndex, pageSize, totalCount)}
            onSettled={animateExpand && isLastWave ? onWaveSettled : undefined}
            itineraryLookup={itineraryLookup}
            canPlanMore={canPlanMore}
            isAuthenticated={isAuthenticated}
            onTogglePlusOne={actionTogglePlusOne}
          />
        );
      })}
    </div>
  );
});
