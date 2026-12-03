import { useCallback, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';

export interface ScrollUpIntentOptions {
  minScrollPx: number;
  upDeltaPx: number;
  downDeltaPx: number;
}

export function scrollWindowToTop(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Tracks whether the user has scrolled past `minScrollPx` and shown sustained
 * upward scroll intent (ignoring trackpad micro-jitter on direction reversals).
 */
export function useScrollUpIntent({ minScrollPx, upDeltaPx, downDeltaPx }: ScrollUpIntentOptions) {
  const [visible, setVisible] = useState(false);
  const { scrollY } = useScroll();
  const lastScrollYRef = useRef(0);
  const accumulatedDeltaRef = useRef(0);

  useMotionValueEvent(scrollY, 'change', (currentY) => {
    if (currentY <= minScrollPx) {
      accumulatedDeltaRef.current = 0;
      lastScrollYRef.current = currentY;
      setVisible(false);
      return;
    }

    const delta = currentY - lastScrollYRef.current;
    lastScrollYRef.current = currentY;

    if ((delta > 0 && accumulatedDeltaRef.current < 0) || (delta < 0 && accumulatedDeltaRef.current > 0)) {
      accumulatedDeltaRef.current = delta;
    } else {
      accumulatedDeltaRef.current += delta;
    }

    if (accumulatedDeltaRef.current <= -upDeltaPx) {
      setVisible(true);
    } else if (accumulatedDeltaRef.current >= downDeltaPx) {
      setVisible(false);
    }
  });

  const scrollToTop = useCallback(() => {
    scrollWindowToTop();
  }, []);

  return { visible, scrollToTop };
}
