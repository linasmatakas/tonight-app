import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { FEED_WAVE_TIMING } from '../utils/feedWaveConfig';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Coordinates the `0fr -> 1fr` CSS grid row expansion and post-transition
 * overflow release for newly appended feed waves.
 */
export function useWaveExpand(animateExpand: boolean, onSettled?: () => void) {
  const skipAnimation = !animateExpand || prefersReducedMotion();
  const [expanded, setExpanded] = useState(skipAnimation);
  const [settled, setSettled] = useState(skipAnimation);
  const settledRef = useRef(skipAnimation);
  const fallbackTimerRef = useRef<number | undefined>(undefined);
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

  const markSettled = useCallback(() => {
    if (settledRef.current) {
      return;
    }
    settledRef.current = true;
    if (fallbackTimerRef.current !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = undefined;
    }
    setSettled(true);
    onSettledRef.current?.();
  }, []);

  useEffect(() => {
    if (!animateExpand) {
      return;
    }

    if (prefersReducedMotion()) {
      onSettledRef.current?.();
      return;
    }

    if (typeof window === 'undefined') {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setExpanded(true);
      fallbackTimerRef.current = window.setTimeout(() => {
        markSettled();
      }, FEED_WAVE_TIMING.EXPAND_DURATION_MS + FEED_WAVE_TIMING.EXPAND_SETTLE_BUFFER_MS);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      if (fallbackTimerRef.current !== undefined) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = undefined;
      }
    };
  }, [animateExpand, markSettled]);

  const listenTransitionEnd = useCallback(
    (event: React.TransitionEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') {
        markSettled();
      }
    },
    [markSettled],
  );

  return { expanded, settled, listenTransitionEnd };
}
