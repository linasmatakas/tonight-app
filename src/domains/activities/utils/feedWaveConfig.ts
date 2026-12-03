import type { FeedWaveMilestone } from '#shared/types';

export const FEED_WAVE_PAGE_SIZE_MOBILE = 8;
export const FEED_WAVE_PAGE_SIZE_DESKTOP = 12;

export const FEED_WAVE_TIMING = {
  COUNTDOWN_MOBILE_MS: 2000,
  COUNTDOWN_DESKTOP_MS: 3000,
  DOCK_SETTLE_MS: 260,
  EXPAND_DURATION_MS: 220,
  EXPAND_SETTLE_BUFFER_MS: 40,
  CARD_STAGGER_STEP_MS: 24,
} as const;

export const FEED_WAVE_OBSERVER = {
  VISIBLE_THRESHOLD: 0.6,
  PREFETCH_ROOT_MARGIN: '0px 0px 480px 0px',
} as const;

export const FEED_WAVE_MILESTONE = {
  STEP: 24,
  MIN_TOTAL: 48,
  MIN_REMAINING: 16,
} as const;

export const BACK_TO_TOP_SCROLL_CONFIG = {
  MIN_SCROLL_PX: 400,
  UP_DELTA_PX: 40,
  DOWN_DELTA_PX: 24,
} as const;

/**
 * Resolves the milestone divider displayed before a given wave index, if the
 * cumulative item boundary aligns with the milestone cadence and enough items remain.
 */
export function resolveWaveMilestone(
  waveIndex: number,
  pageSize: number,
  totalCount: number,
): FeedWaveMilestone | undefined {
  const prevSeenCount = waveIndex * pageSize;
  if (
    totalCount >= FEED_WAVE_MILESTONE.MIN_TOTAL &&
    prevSeenCount > 0 &&
    prevSeenCount % FEED_WAVE_MILESTONE.STEP === 0 &&
    totalCount - prevSeenCount >= FEED_WAVE_MILESTONE.MIN_REMAINING
  ) {
    return { seenCount: prevSeenCount, totalCount };
  }
  return undefined;
}
