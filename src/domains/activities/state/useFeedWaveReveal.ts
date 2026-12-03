import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Activity } from '#shared/types';

export interface UseFeedWaveRevealParams {
  activities: Activity[];
  pageSize: number;
  contextKey: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPageError?: string;
  fetchNextPage: () => Promise<unknown>;
}

/**
 * Headless wave orchestration hook that slices loaded activities into waves,
 * holds prefetched pages in TanStack cache until revealed, and tracks which
 * wave indices should animate on expansion.
 */
export function useFeedWaveReveal({
  activities,
  pageSize,
  contextKey,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPageError,
  fetchNextPage,
}: UseFeedWaveRevealParams) {
  const activityWaves = useMemo(() => {
    const waves: Activity[][] = [];
    for (let i = 0; i < activities.length; i += pageSize) {
      waves.push(activities.slice(i, i + pageSize));
    }
    return waves;
  }, [activities, pageSize]);

  // Track the wave count already present when the grid context mounts so returning from Map
  // renders cached waves immediately at full height instead of collapsing them to 0fr.
  const [waveBaseline, setWaveBaseline] = useState<{ key: string; count: number }>(() => ({
    key: contextKey,
    count: activityWaves.length,
  }));
  if (waveBaseline.key !== contextKey) {
    setWaveBaseline({ key: contextKey, count: activityWaves.length });
  }
  const animateFromWaveIndex = Math.max(1, waveBaseline.key === contextKey ? waveBaseline.count : activityWaves.length);

  // Hold prefetched waves in TanStack cache until revealed so the cassette expands waves instantaneously
  const [revealedWavesState, setRevealedWavesState] = useState<{ key: string; count: number }>(() => ({
    key: contextKey,
    count: Math.max(1, activityWaves.length),
  }));
  if (revealedWavesState.key !== contextKey) {
    setRevealedWavesState({ key: contextKey, count: Math.max(1, activityWaves.length) });
  }
  const [isWaitingForReveal, setIsWaitingForReveal] = useState(false);

  const activeRevealedCount =
    revealedWavesState.key === contextKey ? revealedWavesState.count : Math.max(1, activityWaves.length);
  const visibleWavesCount = activityWaves.length > 0 ? Math.min(activeRevealedCount, activityWaves.length) : 0;
  const visibleWaves = useMemo(() => activityWaves.slice(0, visibleWavesCount), [activityWaves, visibleWavesCount]);
  const visibleLoadedCount = useMemo(() => visibleWaves.reduce((sum, wave) => sum + wave.length, 0), [visibleWaves]);
  const hasPrefetchedWave = activityWaves.length > visibleWavesCount;
  const hasMoreWaves = hasPrefetchedWave || hasNextPage;

  useEffect(() => {
    setIsWaitingForReveal(false);
  }, [contextKey]);

  useEffect(() => {
    if (!isWaitingForReveal) {
      return;
    }
    if (hasPrefetchedWave) {
      setIsWaitingForReveal(false);
      setRevealedWavesState((prev) => ({
        key: contextKey,
        count: (prev.key === contextKey ? prev.count : visibleWavesCount) + 1,
      }));
    } else if (!isFetchingNextPage && !fetchNextPageError) {
      setIsWaitingForReveal(false);
    }
  }, [isWaitingForReveal, hasPrefetchedWave, isFetchingNextPage, fetchNextPageError, contextKey, visibleWavesCount]);

  const prefetchNextWave = useCallback(() => {
    if (hasPrefetchedWave || !hasNextPage || isFetchingNextPage || fetchNextPageError) {
      return;
    }
    void fetchNextPage();
  }, [hasPrefetchedWave, hasNextPage, isFetchingNextPage, fetchNextPageError, fetchNextPage]);

  const revealNextWave = useCallback(() => {
    if (hasPrefetchedWave) {
      setIsWaitingForReveal(false);
      setRevealedWavesState((prev) => ({
        key: contextKey,
        count: (prev.key === contextKey ? prev.count : visibleWavesCount) + 1,
      }));
      return;
    }
    if (!hasNextPage) {
      return;
    }
    setIsWaitingForReveal(true);
    if (!isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [hasPrefetchedWave, contextKey, visibleWavesCount, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return {
    visibleWaves,
    visibleWavesCount,
    visibleLoadedCount,
    animateFromWaveIndex,
    hasMoreWaves,
    isLoadingNextWave: isWaitingForReveal && isFetchingNextPage,
    revealError: isWaitingForReveal ? fetchNextPageError : undefined,
    prefetchNextWave,
    revealNextWave,
  };
}
