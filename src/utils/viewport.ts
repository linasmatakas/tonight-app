export interface ViewportRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

/**
 * Returns true when a laid-out element rect lies completely outside the viewport bounds.
 * Defaults to `window.innerWidth` / `window.innerHeight` when omitted, and returns false
 * for zero-sized rects or non-layout environments (SSR / jsdom).
 */
export function isRectOffscreen(
  rect: ViewportRect,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0,
): boolean {
  if ((rect.width <= 0 && rect.height <= 0) || viewportWidth <= 0 || viewportHeight <= 0) {
    return false;
  }
  return rect.bottom <= 0 || rect.top >= viewportHeight || rect.right <= 0 || rect.left >= viewportWidth;
}
