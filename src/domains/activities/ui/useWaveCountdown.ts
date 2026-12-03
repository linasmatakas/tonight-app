import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useInView, useMotionValue, useMotionValueEvent } from 'motion/react';
import { useBreakpoint } from '#shared/hooks/ui';
import { Breakpoint, FeedWaveStatus } from '#shared/types';
import { FEED_WAVE_OBSERVER, FEED_WAVE_TIMING } from '../utils/feedWaveConfig';

export interface UseWaveCountdownParams {
  loadedCount: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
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
  fetchNextPageError,
  onLoadNextWave,
  onPrefetchNextWave,
}: UseWaveCountdownParams) {
  const isDesktop = useBreakpoint(Breakpoint.LG);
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
  const [isSettling, setIsSettling] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(fullCountdownSeconds);

  // Silently prefetch the next wave once the dock approaches within ~1–2 rows of the viewport
  useEffect(() => {
    if (isNearViewport) {
      onPrefetchNextWaveRef.current?.();
    }
  }, [isNearViewport, loadedCount]);

  // Brief settle window after a new wave expands or breakpoint duration changes
  useEffect(() => {
    setIsSettling(true);
    countdownProgress.set(0);
    setCountdownSeconds(fullCountdownSeconds);

    let cancelled = false;
    const settleControls = animate(0, 1, {
      duration: FEED_WAVE_TIMING.DOCK_SETTLE_MS / 1000,
      onComplete: () => {
        if (!cancelled) {
          setIsSettling(false);
        }
      },
    });

    return () => {
      cancelled = true;
      settleControls.stop();
    };
  }, [loadedCount, fullCountdownSeconds, countdownProgress]);

  const isCountdownArmed = isDockInView && !isSettling;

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

  const status: FeedWaveStatus = !hasNextPage
    ? FeedWaveStatus.COMPLETE
    : isFetchingNextPage
      ? FeedWaveStatus.LOADING
      : fetchNextPageError
        ? FeedWaveStatus.ERROR
        : isPaused
          ? FeedWaveStatus.PAUSED
          : isCountdownArmed
            ? FeedWaveStatus.COUNTDOWN
            : FeedWaveStatus.IDLE;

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
