import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useInView, useMotionValue, useMotionValueEvent } from 'motion/react';
import { useViewport } from '#shared/store/ui';
import { FeedWaveStatus } from '#shared/types';
import { FEED_WAVE_OBSERVER, FEED_WAVE_TIMING } from '../utils/feedWaveConfig';

export interface UseWaveCountdownParams {
  loadedCount: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isWaveExpanding?: boolean;
  fetchNextPageError?: string;
  onLoadNextWave: () => void;
  onPrefetchNextWave?: () => void;
}

/**
 * Declarative `motion/react`-backed hook owning viewport visibility, silent
 * prefetch triggering, GPU-driven wall-clock countdown progress, and pause/hover
 * holds for `FeedWaveDock`.
 */
export function useWaveCountdown({
  loadedCount,
  hasNextPage,
  isFetchingNextPage,
  isWaveExpanding = false,
  fetchNextPageError,
  onLoadNextWave,
  onPrefetchNextWave,
}: UseWaveCountdownParams) {
  const isDesktop = useViewport((s) => s.isDesktop);
  const countdownDurationSec =
    (isDesktop ? FEED_WAVE_TIMING.COUNTDOWN_DESKTOP_MS : FEED_WAVE_TIMING.COUNTDOWN_MOBILE_MS) / 1000;
  const fullCountdownSeconds = Math.max(1, Math.ceil(countdownDurationSec));

  const dockRef = useRef<HTMLDivElement>(null);
  const onLoadNextWaveRef = useRef(onLoadNextWave);
  onLoadNextWaveRef.current = onLoadNextWave;
  const onPrefetchNextWaveRef = useRef(onPrefetchNextWave);
  onPrefetchNextWaveRef.current = onPrefetchNextWave;

  const isNearViewport = useInView(dockRef, { margin: FEED_WAVE_OBSERVER.PREFETCH_ROOT_MARGIN });
  const isDockInView = useInView(dockRef, { amount: FEED_WAVE_OBSERVER.VISIBLE_THRESHOLD });

  const countdownProgress = useMotionValue(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(fullCountdownSeconds);

  // Silently prefetch the next wave once the dock approaches within ~1–2 rows of the viewport
  useEffect(() => {
    if (isNearViewport) {
      onPrefetchNextWaveRef.current?.();
    }
  }, [isNearViewport, loadedCount]);

  // Reset countdown progress whenever a new wave loads or the breakpoint duration changes
  useEffect(() => {
    countdownProgress.set(0);
    setCountdownSeconds(fullCountdownSeconds);
  }, [loadedCount, fullCountdownSeconds, countdownProgress]);

  const isCountdownArmed = isDockInView && !isWaveExpanding;

  // Reset countdown when the user scrolls away from the dock or the wave state can no longer tick
  useEffect(() => {
    if (!isCountdownArmed || !hasNextPage || Boolean(fetchNextPageError)) {
      countdownProgress.set(0);
      setCountdownSeconds(fullCountdownSeconds);
    }
  }, [isCountdownArmed, hasNextPage, fetchNextPageError, fullCountdownSeconds, countdownProgress]);

  // Only re-render when the displayed integer second changes (3 -> 2 -> 1)
  useMotionValueEvent(countdownProgress, 'change', (latest) => {
    const remainingSec = Math.max(0, (1 - latest) * countdownDurationSec);
    setCountdownSeconds(Math.max(1, Math.ceil(remainingSec)));
  });

  // Hold the animation while hovered or paused; resume from exact remaining wall-clock duration
  const shouldRunCountdown =
    hasNextPage && !isFetchingNextPage && !fetchNextPageError && !isPaused && !isHovered && isCountdownArmed;

  useEffect(() => {
    if (!shouldRunCountdown) {
      return;
    }

    const currentProgress = countdownProgress.get();
    if (currentProgress >= 1) {
      onLoadNextWaveRef.current();
      return;
    }

    let cancelled = false;
    const remainingDurationSec = Math.max(0, (1 - currentProgress) * countdownDurationSec);
    const controls = animate(countdownProgress, 1, {
      duration: remainingDurationSec,
      ease: 'linear',
      onComplete: () => {
        if (!cancelled) {
          onLoadNextWaveRef.current();
        }
      },
    });

    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [shouldRunCountdown, countdownDurationSec, countdownProgress]);

  let status: FeedWaveStatus = FeedWaveStatus.IDLE;
  if (!hasNextPage) {
    status = FeedWaveStatus.COMPLETE;
  } else if (isFetchingNextPage) {
    status = FeedWaveStatus.LOADING;
  } else if (fetchNextPageError) {
    status = FeedWaveStatus.ERROR;
  } else if (isPaused) {
    status = FeedWaveStatus.PAUSED;
  } else if (isCountdownArmed) {
    status = FeedWaveStatus.COUNTDOWN;
  }

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  return {
    dockRef,
    status,
    isPaused,
    isHovered,
    setIsHovered,
    countdownSeconds,
    countdownProgress,
    togglePause,
  };
}
