import React from 'react';
import { Divider } from '#shared/ui';
import { Activity, DividerTone, type FeedWaveMilestone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { FEED_WAVE_TIMING, resolveWaveMilestone } from '../utils/feedWaveConfig';
import { ActivityCard } from './ActivityCard';
import { useWaveExpand } from './useWaveExpand';

interface FeedWaveRowGroupProps {
  items: Activity[];
  animateExpand: boolean;
  milestoneBefore?: FeedWaveMilestone;
}

/**
 * Expands newly appended feed waves with a fast `grid-template-rows: 0fr -> 1fr`
 * transition so any leading milestone divider, cassette, and footer glide smoothly together.
 */
function FeedWaveRowGroup({ items, animateExpand, milestoneBefore }: FeedWaveRowGroupProps) {
  const { expanded, settled } = useWaveExpand(animateExpand);

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows] duration-[220ms] ease-decelerate motion-reduce:transition-none',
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
              className="grid animate-feed-card-enter motion-reduce:animate-none"
              style={{ animationDelay: `${idx * FEED_WAVE_TIMING.CARD_STAGGER_STEP_MS}ms` }}
            >
              <ActivityCard activity={activity} />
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
}

export function FeedWaveList({ waves, feedKey, pageSize, totalCount, animateFromWaveIndex }: FeedWaveListProps) {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {waves.map((waveItems, waveIndex) => (
        <FeedWaveRowGroup
          key={`${feedKey}:wave-${waveIndex}`}
          items={waveItems}
          animateExpand={waveIndex >= animateFromWaveIndex}
          milestoneBefore={resolveWaveMilestone(waveIndex, pageSize, totalCount)}
        />
      ))}
    </div>
  );
}
