import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Activity } from '#shared/types';
import type { Result } from '#shared/utils/result';

export interface UseFeedWaveRevealParams {
  activities: Activity[];
  pageSize: number;
  contextKey: string;
  isGridView: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPageError?: string;
  fetchNextPage: () => Promise<Result<void, string>>;
  onRevealError?: (error: string) => void;
}

interface WaveRevealState {
  key: string;
  revealedCount: number;
  animateFromWaveIndex: number;
  isWaitingForReveal: boolean;
  isWaveExpanding: boolean;
  lastGridActive: boolean;
}

function reconcileWaveRevealState(
  prev: WaveRevealState,
  contextKey: string,
  isGridView: boolean,
  waveCount: number,
): WaveRevealState {
  if (prev.key !== contextKey) {
    return {
      key: contextKey,
      revealedCount: 1,
      animateFromWaveIndex: 1,
      isWaitingForReveal: false,
      isWaveExpanding: false,
      lastGridActive: isGridView,
    };
  }

  if (prev.lastGridActive !== isGridView) {
    return {
      ...prev,
      lastGridActive: isGridView,
      isWaveExpanding: false,
      isWaitingForReveal: isGridView ? prev.isWaitingForReveal : false,
      animateFromWaveIndex: isGridView
        ? Math.max(1, Math.min(prev.revealedCount, waveCount))
        : prev.animateFromWaveIndex,
    };
  }

  return prev;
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
  isGridView,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPageError,
  fetchNextPage,
  onRevealError,
}: UseFeedWaveRevealParams) {
  const activityWaves = useMemo(() => {
    const waves: Activity[][] = [];
    for (let i = 0; i < activities.length; i += pageSize) {
      waves.push(activities.slice(i, i + pageSize));
    }
    return waves;
  }, [activities, pageSize]);

  // Single keyed state machine: resets synchronously on filter context changes (zero 1-frame bleed)
  // and preserves revealed count across Map -> Grid returns without exposing unrequested prefetches.
  const [revealState, setRevealState] = useState<WaveRevealState>(() => ({
    key: contextKey,
    revealedCount: 1,
    animateFromWaveIndex: 1,
    isWaitingForReveal: false,
    isWaveExpanding: false,
    lastGridActive: isGridView,
  }));

  const effectiveState = reconcileWaveRevealState(revealState, contextKey, isGridView, activityWaves.length);

  if (effectiveState !== revealState) {
    setRevealState(effectiveState);
  }

  const activeGridContextRef = useRef<string | undefined>(isGridView ? contextKey : undefined);
  const onRevealErrorRef = useRef(onRevealError);
  onRevealErrorRef.current = onRevealError;

  useEffect(() => {
    activeGridContextRef.current = isGridView ? contextKey : undefined;
    return () => {
      activeGridContextRef.current = undefined;
    };
  }, [isGridView, contextKey]);

  const visibleWavesCount = activityWaves.length > 0 ? Math.min(effectiveState.revealedCount, activityWaves.length) : 0;
  const visibleWaves = useMemo(() => activityWaves.slice(0, visibleWavesCount), [activityWaves, visibleWavesCount]);
  const visibleLoadedCount = useMemo(() => visibleWaves.reduce((sum, wave) => sum + wave.length, 0), [visibleWaves]);
  const hasPrefetchedWave = activityWaves.length > visibleWavesCount;
  const hasMoreWaves = hasPrefetchedWave || hasNextPage;

  useEffect(() => {
    if (!effectiveState.isWaitingForReveal) {
      return;
    }
    if (hasPrefetchedWave) {
      setRevealState((prev) => {
        if (prev.key !== contextKey) {
          return prev;
        }
        return {
          ...prev,
          revealedCount: prev.revealedCount + 1,
          isWaitingForReveal: false,
          isWaveExpanding: true,
        };
      });
    } else if (!isFetchingNextPage && !fetchNextPageError) {
      setRevealState((prev) => (prev.isWaitingForReveal ? { ...prev, isWaitingForReveal: false } : prev));
    }
  }, [effectiveState.isWaitingForReveal, hasPrefetchedWave, isFetchingNextPage, fetchNextPageError, contextKey]);

  const prefetchNextWave = useCallback(() => {
    if (hasPrefetchedWave || !hasNextPage || isFetchingNextPage || fetchNextPageError) {
      return;
    }
    void fetchNextPage();
  }, [hasPrefetchedWave, hasNextPage, isFetchingNextPage, fetchNextPageError, fetchNextPage]);

  const revealNextWave = useCallback(() => {
    if (hasPrefetchedWave) {
      setRevealState((prev) => {
        const baseCount = prev.key === contextKey ? prev.revealedCount : visibleWavesCount;
        return {
          ...prev,
          key: contextKey,
          revealedCount: baseCount + 1,
          isWaitingForReveal: false,
          isWaveExpanding: true,
        };
      });
      return;
    }
    if (!hasNextPage) {
      return;
    }
    if (effectiveState.isWaitingForReveal && isFetchingNextPage) {
      return;
    }
    setRevealState((prev) => ({ ...prev, key: contextKey, isWaitingForReveal: true }));
    const activeContextKey = contextKey;
    void fetchNextPage().then((result) => {
      if (!result.ok && activeGridContextRef.current === activeContextKey) {
        onRevealErrorRef.current?.(result.error);
      }
    });
  }, [
    hasPrefetchedWave,
    contextKey,
    visibleWavesCount,
    hasNextPage,
    effectiveState.isWaitingForReveal,
    isFetchingNextPage,
    fetchNextPage,
  ]);

  const markWaveSettled = useCallback(() => {
    setRevealState((prev) => (prev.isWaveExpanding ? { ...prev, isWaveExpanding: false } : prev));
  }, []);

  return {
    visibleWaves,
    visibleWavesCount,
    visibleLoadedCount,
    animateFromWaveIndex: effectiveState.animateFromWaveIndex,
    hasMoreWaves,
    isWaveExpanding: effectiveState.isWaveExpanding,
    isLoadingNextWave: effectiveState.isWaitingForReveal && isFetchingNextPage,
    revealError: effectiveState.isWaitingForReveal ? fetchNextPageError : undefined,
    prefetchNextWave,
    revealNextWave,
    markWaveSettled,
  };
}
