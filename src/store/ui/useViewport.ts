import { create } from 'zustand';

const VIEWPORT_QUERIES = {
  tablet: '(min-width: 640px)',
  desktop: '(min-width: 1024px)',
} as const;

export interface ViewportState {
  /** Viewport is below `640px` (`< sm`). */
  readonly isMobile: boolean;
  /** Viewport is between `640px` and `1023px` (`sm` – `lg`). */
  readonly isTablet: boolean;
  /** Viewport meets or exceeds `1024px` (`>= lg`). */
  readonly isDesktop: boolean;
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return { isMobile: true, isTablet: false, isDesktop: false };
  }

  const isDesktop = window.matchMedia(VIEWPORT_QUERIES.desktop).matches;
  const isTabletUp = window.matchMedia(VIEWPORT_QUERIES.tablet).matches;

  return {
    isMobile: !isTabletUp,
    isTablet: isTabletUp && !isDesktop,
    isDesktop,
  };
}

/**
 * Global Zustand store for responsive viewport tiers (`isMobile` / `isTablet` / `isDesktop`),
 * synced by a single shared set of `window.matchMedia` listeners.
 * Prefer primitive selectors (`useViewport((s) => s.isDesktop)`) so components only re-render
 * when their specific tier flips.
 */
export const useViewport = create<ViewportState>(() => readViewportState());

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const syncViewport = () => {
    useViewport.setState(readViewportState());
  };

  Object.values(VIEWPORT_QUERIES).forEach((query) => {
    window.matchMedia(query).addEventListener('change', syncViewport);
  });
}
