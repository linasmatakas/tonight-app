/**
 * Centralized Generic Animation Tokens & Presets
 *
 * Structured into reusable semantic tiers:
 * - Durations: MICRO (0.15s), PANEL (0.225s), OVERLAY (0.3s)
 * - Scales: ACCENT (0.8), SURFACE (0.85), PRESS (0.96)
 * - Easing: DECELERATE, ACCELERATE
 */

export const ANIMATION_DURATION = {
  /** 150ms: Quick micro-interactions, button hover/press states, icons, tooltips */
  MICRO: 0.15,
  /** 225ms: Floating panels, dropdown listboxes, popover menus, bottom action sheets */
  PANEL: 0.225,
  /** 300ms: Modal dialog cards, full-screen containers, overlay backdrop scrims */
  OVERLAY: 0.3,
} as const;

export const ANIMATION_SCALE = {
  /** 0.8: High-visibility bloom entrance for focused popovers, dropdowns, and cards */
  ACCENT: 0.8,
  /** 0.85: Calibrated entrance scale for wide modal cards to prevent visual disorientation */
  SURFACE: 0.85,
  /** 0.96: Tactile feedback on button/control active press states without layout reflow */
  PRESS: 0.96,
} as const;

export const ANIMATION_EASING = {
  /** Fluid deceleration settling curve (standard iOS/macOS spring feel) */
  DECELERATE: [0.16, 1, 0.3, 1] as [number, number, number, number],
  /** Rapid acceleration curve for dismissals and exits */
  ACCELERATE: [0.4, 0, 1, 1] as [number, number, number, number],
} as const;

/**
 * Generic Motion configuration for directional floating panels (Select, Autocomplete, Popovers).
 * Expands visibly from scale 0.8 with placement-aware directional slide.
 */
export const getDirectionalPanelMotionConfig = (placement: 'top' | 'bottom') => ({
  initial: {
    opacity: 0,
    y: placement === 'top' ? 14 : -14,
    scale: ANIMATION_SCALE.ACCENT, // 0.8 start point
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
  transition: {
    duration: ANIMATION_DURATION.PANEL, // 0.225s
    ease: ANIMATION_EASING.DECELERATE,
  },
});
