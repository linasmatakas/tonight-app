import { useEffect, useState } from 'react';
import { FEED_WAVE_TIMING } from '../utils/feedWaveConfig';

/**
 * Coordinates the `0fr -> 1fr` CSS grid row expansion and post-transition
 * overflow release for newly appended feed waves.
 */
export function useWaveExpand(animateExpand: boolean) {
  const [expanded, setExpanded] = useState(!animateExpand);
  const [settled, setSettled] = useState(!animateExpand);

  useEffect(() => {
    if (!animateExpand || typeof window === 'undefined') {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setExpanded(true);
    });
    const settleTimer = window.setTimeout(() => {
      setSettled(true);
    }, FEED_WAVE_TIMING.EXPAND_DURATION_MS + FEED_WAVE_TIMING.EXPAND_SETTLE_BUFFER_MS);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(settleTimer);
    };
  }, [animateExpand]);

  return { expanded, settled };
}
