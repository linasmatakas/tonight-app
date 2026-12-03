import { useSyncExternalStore } from 'react';
import { Breakpoint } from '#shared/types';

const BREAKPOINT_MIN_WIDTH_PX: Record<Breakpoint, number> = {
  [Breakpoint.SM]: 640,
  [Breakpoint.MD]: 768,
  [Breakpoint.LG]: 1024,
  [Breakpoint.XL]: 1280,
};

function getMediaQuery(breakpoint: Breakpoint): string {
  return `(min-width: ${BREAKPOINT_MIN_WIDTH_PX[breakpoint]}px)`;
}

/**
 * Synchronously checks whether the current viewport meets or exceeds a Tailwind breakpoint.
 * Safe for non-browser or test environments where `window.matchMedia` is unavailable.
 */
export function matchesBreakpoint(breakpoint: Breakpoint): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(getMediaQuery(breakpoint)).matches;
}

/**
 * Reactive hook returning `true` when the viewport meets or exceeds the given Tailwind breakpoint.
 * Backed by `window.matchMedia` via `useSyncExternalStore` for flicker-free conditional rendering.
 */
export function useBreakpoint(breakpoint: Breakpoint): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const mql = window.matchMedia(getMediaQuery(breakpoint));
      mql.addEventListener('change', onStoreChange);
      return () => {
        mql.removeEventListener('change', onStoreChange);
      };
    },
    () => matchesBreakpoint(breakpoint),
    () => false,
  );
}

interface ViewportState {
  /** Viewport is below `Breakpoint.SM` (`< 640px`). */
  isMobile: boolean;
  /** Viewport is between `Breakpoint.SM` and `Breakpoint.LG` (`640px – 1023px`). */
  isTablet: boolean;
  /** Viewport meets or exceeds `Breakpoint.LG` (`>= 1024px`). */
  isDesktop: boolean;
}

/**
 * Semantic viewport helper derived from canonical Tailwind breakpoints (`SM` / `LG`).
 */
export function useViewport(): ViewportState {
  const isAtLeastSm = useBreakpoint(Breakpoint.SM);
  const isDesktop = useBreakpoint(Breakpoint.LG);
  return {
    isMobile: !isAtLeastSm,
    isTablet: isAtLeastSm && !isDesktop,
    isDesktop,
  };
}
