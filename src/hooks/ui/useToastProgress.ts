import { useState, useEffect, useRef, useCallback, RefObject } from 'react';

const REWIND_BUFFER_MS = 2000;
const REWIND_TRANSITION_CSS = 'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)';

export interface UseToastProgressOptions {
  duration: number;
  onExpire: () => void;
}

export interface UseToastProgressResult {
  progressBarRef: RefObject<HTMLDivElement | undefined>;
  isPaused: boolean;
  pause: () => void;
  resume: () => void;
}

/**
 * Encapsulates the 60fps countdown progress bar, reading pause/resume,
 * 2-second rewind interaction, and background tab visibility lifecycle.
 */
export const useToastProgress = ({
  duration,
  onExpire,
}: UseToastProgressOptions): UseToastProgressResult => {
  const [isPaused, setIsPaused] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | undefined>(undefined);

  // Keep a stable ref to onExpire so callback identity changes in parent never trigger restarts
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const remainingTimeRef = useRef<number>(duration);
  const startTimeRef = useRef<number>(Date.now());
  const timerIdRef = useRef<NodeJS.Timeout>(undefined);
  const animFrameIdRef = useRef<number>(undefined);
  const isPausedRef = useRef(false);
  const isRewindingRef = useRef(false);

  const stopAnimation = useCallback(() => {
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = undefined;
    }
  }, []);

  const startAnimation = useCallback(() => {
    if (duration <= 0 || isPausedRef.current) {
      return;
    }
    stopAnimation();

    const tick = () => {
      if (isPausedRef.current) {
        return;
      }

      if (!isRewindingRef.current && progressBarRef.current) {
        const elapsedSinceStart = Date.now() - startTimeRef.current;
        const currentRemaining = Math.max(0, remainingTimeRef.current - elapsedSinceStart);
        const fraction = Math.max(0, Math.min(1, currentRemaining / duration));
        progressBarRef.current.style.transform = `scaleX(${fraction})`;
      }

      animFrameIdRef.current = requestAnimationFrame(tick);
    };

    animFrameIdRef.current = requestAnimationFrame(tick);
  }, [duration, stopAnimation]);

  const startTimer = useCallback(
    (durationMs: number) => {
      if (durationMs <= 0) {
        return;
      }
      if (timerIdRef.current) {
        clearTimeout(timerIdRef.current);
      }
      startTimeRef.current = Date.now();
      timerIdRef.current = setTimeout(() => {
        onExpireRef.current();
      }, durationMs);
    },
    [] // stable: depends only on onExpireRef
  );

  // Initial countdown timer and animation setup - runs ONCE per toast lifecycle (or if duration changes)
  useEffect(() => {
    if (duration > 0) {
      startTimer(duration);
      startAnimation();
    }
    return () => {
      if (timerIdRef.current) {
        clearTimeout(timerIdRef.current);
      }
      stopAnimation();
    };
  }, [duration, startTimer, startAnimation, stopAnimation]);

  // Pause timer and animation when document is hidden (background tab) to avoid drift
  useEffect(() => {
    if (duration <= 0) {
      return;
    }

    const listenVisibilityChange = () => {
      if (document.hidden) {
        if (!isPausedRef.current) {
          if (timerIdRef.current) {
            clearTimeout(timerIdRef.current);
          }
          stopAnimation();
          const elapsed = Date.now() - startTimeRef.current;
          remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed);
        }
      } else {
        if (!isPausedRef.current && remainingTimeRef.current > 0) {
          startTimer(remainingTimeRef.current);
          startAnimation();
        } else if (!isPausedRef.current && remainingTimeRef.current <= 0) {
          onExpireRef.current();
        }
      }
    };

    document.addEventListener('visibilitychange', listenVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', listenVisibilityChange);
    };
  }, [duration, startTimer, startAnimation, stopAnimation]);

  // Idempotent pause on hover/focus
  const pause = useCallback(() => {
    if (duration <= 0 || isPausedRef.current) {
      return;
    }
    setIsPaused(true);
    isPausedRef.current = true;
    stopAnimation();

    if (timerIdRef.current) {
      clearTimeout(timerIdRef.current);
    }

    const elapsed = Date.now() - startTimeRef.current;
    const currentRemaining = Math.max(0, remainingTimeRef.current - elapsed);

    // If remaining time is below 2,000ms, rewind back up to 2,000ms (or duration if shorter)
    const targetBufferMs = Math.min(duration, REWIND_BUFFER_MS);
    const shouldRewind = currentRemaining < targetBufferMs;
    const newRemaining = Math.max(currentRemaining, targetBufferMs);
    remainingTimeRef.current = newRemaining;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (progressBarRef.current) {
      const targetFraction = Math.max(0, Math.min(1, newRemaining / duration));
      if (shouldRewind && !prefersReducedMotion) {
        isRewindingRef.current = true;
        progressBarRef.current.style.transition = REWIND_TRANSITION_CSS;
        progressBarRef.current.style.transform = `scaleX(${targetFraction})`;
      } else {
        isRewindingRef.current = false;
        progressBarRef.current.style.transition = 'none';
        progressBarRef.current.style.transform = `scaleX(${targetFraction})`;
      }
    }
  }, [duration, stopAnimation]);

  // Resume countdown on mouse leave / blur
  const resume = useCallback(() => {
    if (duration <= 0 || !isPausedRef.current) {
      return;
    }
    setIsPaused(false);
    isPausedRef.current = false;
    isRewindingRef.current = false;

    if (progressBarRef.current) {
      progressBarRef.current.style.transition = 'none';
    }

    startTimer(remainingTimeRef.current);
    startAnimation();
  }, [duration, startTimer, startAnimation]);

  return {
    progressBarRef,
    isPaused,
    pause,
    resume,
  };
};
