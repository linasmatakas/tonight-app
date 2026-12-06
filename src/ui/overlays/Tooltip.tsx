import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { useTouchLongPress } from '#shared/hooks/ui';
import { TooltipPlacement } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { isRectOffscreen } from '#shared/utils/viewport';

export interface TooltipProps {
  /** Text or ReactNode content rendered inside the floating tooltip bubble. */
  content: React.ReactNode;
  /** Preferred anchor direction relative to the trigger (auto-flips on viewport collision). */
  placement?: TooltipPlacement;
  /** Hover/focus delay in milliseconds before revealing the tooltip. */
  delayMs?: number;
  /** Suppresses tooltip display when true. */
  disabled?: boolean;
  /** Additional Tailwind utility classes applied to the tooltip bubble. */
  className?: string;
  /** Single interactive trigger element that receives `aria-describedby`. */
  children: React.ReactElement<{ 'aria-describedby'?: string }>;
}

type ResolvedTooltipPlacement =
  TooltipPlacement.TOP | TooltipPlacement.BOTTOM | TooltipPlacement.LEFT | TooltipPlacement.RIGHT;

const VIEWPORT_EDGE_PADDING_PX = 8;
const POINTER_TOOLTIP_GAP_PX = 8;
const TOUCH_TOOLTIP_GAP_PX = 28;

function resolvePreferredPlacement(placement: TooltipPlacement | undefined): ResolvedTooltipPlacement {
  if (
    placement === TooltipPlacement.TOP ||
    placement === TooltipPlacement.BOTTOM ||
    placement === TooltipPlacement.LEFT ||
    placement === TooltipPlacement.RIGHT
  ) {
    return placement;
  }
  return TooltipPlacement.BOTTOM;
}

const computePlacement = (
  placement: TooltipPlacement | undefined,
  triggerRect: DOMRect,
  tooltipWidth: number,
  tooltipHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding: number,
  gap: number,
): ResolvedTooltipPlacement => {
  if (!placement || placement === TooltipPlacement.AUTO) {
    const spaceAbove = triggerRect.top;
    const spaceBelow = viewportHeight - triggerRect.bottom;

    if (spaceAbove >= tooltipHeight + gap + padding) {
      return TooltipPlacement.TOP;
    }
    if (spaceBelow >= tooltipHeight + gap + padding) {
      return TooltipPlacement.BOTTOM;
    }
    return spaceBelow >= spaceAbove ? TooltipPlacement.BOTTOM : TooltipPlacement.TOP;
  }

  const explicitPlacement = resolvePreferredPlacement(placement);

  // Flip placement if requested placement would clip outside viewport
  if (explicitPlacement === TooltipPlacement.TOP && triggerRect.top - tooltipHeight - gap < padding) {
    return TooltipPlacement.BOTTOM;
  }
  if (
    explicitPlacement === TooltipPlacement.BOTTOM &&
    triggerRect.bottom + tooltipHeight + gap > viewportHeight - padding
  ) {
    return TooltipPlacement.TOP;
  }
  if (explicitPlacement === TooltipPlacement.LEFT && triggerRect.left - tooltipWidth - gap < padding) {
    return TooltipPlacement.RIGHT;
  }
  if (
    explicitPlacement === TooltipPlacement.RIGHT &&
    triggerRect.right + tooltipWidth + gap > viewportWidth - padding
  ) {
    return TooltipPlacement.LEFT;
  }

  return explicitPlacement;
};

/**
 * Portaled floating tooltip (`role="tooltip"`) with automatic viewport collision flipping,
 * configurable hover delay, `Escape` dismissal, and `aria-describedby` trigger binding.
 */
export function Tooltip({
  content,
  placement = TooltipPlacement.AUTO,
  delayMs = 150,
  disabled = false,
  className = '',
  children,
}: TooltipProps): React.ReactElement {
  const tooltipId = useId();
  const [isVisible, setIsVisible] = useState(false);
  const [effectivePlacement, setEffectivePlacement] = useState<ResolvedTooltipPlacement>(() =>
    resolvePreferredPlacement(placement),
  );
  const [coords, setCoords] = useState<{ top: number; left: number }>();

  const containerRef = useRef<HTMLDivElement>(undefined);
  const tooltipRef = useRef<HTMLDivElement>(undefined);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isTouchTriggeredRef = useRef(false);

  const dismissTooltip = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
    isTouchTriggeredRef.current = false;
    setIsVisible(false);
    setCoords(undefined);
  }, []);

  const updatePosition = useCallback(() => {
    const containerEl = containerRef.current;
    const tooltipEl = tooltipRef.current;
    if (!containerEl || !tooltipEl) {
      return;
    }

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const triggerRect = containerEl.getBoundingClientRect();
    if (isRectOffscreen(triggerRect, viewportWidth, viewportHeight)) {
      dismissTooltip();
      return;
    }

    // Use offsetWidth/offsetHeight so initial `scale-80` transform never shrinks measured dimensions
    const fallbackRect =
      tooltipEl.offsetWidth === 0 || tooltipEl.offsetHeight === 0 ? tooltipEl.getBoundingClientRect() : undefined;
    const tooltipWidth = tooltipEl.offsetWidth || fallbackRect?.width || 0;
    const tooltipHeight = tooltipEl.offsetHeight || fallbackRect?.height || 0;

    const padding = VIEWPORT_EDGE_PADDING_PX;
    const gap = isTouchTriggeredRef.current ? TOUCH_TOOLTIP_GAP_PX : POINTER_TOOLTIP_GAP_PX;

    const targetPlacement = computePlacement(
      placement,
      triggerRect,
      tooltipWidth,
      tooltipHeight,
      viewportWidth,
      viewportHeight,
      padding,
      gap,
    );

    setEffectivePlacement(targetPlacement);

    let top = 0;
    let left = 0;

    if (targetPlacement === TooltipPlacement.TOP) {
      top = triggerRect.top - tooltipHeight - gap;
      left = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
    } else if (targetPlacement === TooltipPlacement.BOTTOM) {
      top = triggerRect.bottom + gap;
      left = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
    } else if (targetPlacement === TooltipPlacement.LEFT) {
      top = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
      left = triggerRect.left - tooltipWidth - gap;
    } else if (targetPlacement === TooltipPlacement.RIGHT) {
      top = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
      left = triggerRect.right + gap;
    }

    // Clamp horizontally to stay inside viewport
    if (left < padding) {
      left = padding;
    } else if (left + tooltipWidth > viewportWidth - padding) {
      left = viewportWidth - tooltipWidth - padding;
    }

    // Clamp vertically to stay inside viewport
    if (top < padding) {
      top = padding;
    } else if (top + tooltipHeight > viewportHeight - padding) {
      top = viewportHeight - tooltipHeight - padding;
    }

    setCoords({ top, left });
  }, [dismissTooltip, placement]);

  useLayoutEffect(() => {
    if (isVisible) {
      updatePosition();
    }
  }, [isVisible, updatePosition]);

  useEffect(() => {
    if (disabled || !content) {
      dismissTooltip();
    }
  }, [disabled, content, dismissTooltip]);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    const listenScrollOrResize = () => {
      updatePosition();
    };

    const listenKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissTooltip();
      }
    };

    window.addEventListener('resize', listenScrollOrResize);
    window.addEventListener('scroll', listenScrollOrResize, true);
    window.addEventListener('keydown', listenKeyDown);

    return () => {
      window.removeEventListener('resize', listenScrollOrResize);
      window.removeEventListener('scroll', listenScrollOrResize, true);
      window.removeEventListener('keydown', listenKeyDown);
    };
  }, [isVisible, updatePosition, dismissTooltip]);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const showTouchTooltip = useCallback(() => {
    isTouchTriggeredRef.current = true;
    setIsVisible(true);
  }, []);

  const { longPressHandlers, cancelLongPress } = useTouchLongPress({
    enabled: !disabled && Boolean(content),
    onPressStart: dismissTooltip,
    onLongPressStart: showTouchTooltip,
    onLongPressEnd: dismissTooltip,
  });

  const scheduleOpen = () => {
    if (disabled || !content) {
      return;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    isTouchTriggeredRef.current = false;
    timeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setIsVisible(true);
      }
    }, delayMs);
  };

  const actionPointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      return;
    }
    scheduleOpen();
  };

  const actionPointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      return;
    }
    dismissTooltip();
  };

  const actionFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.target.matches(':focus-visible')) {
      return;
    }
    scheduleOpen();
  };

  const actionDismiss = () => {
    cancelLongPress();
    dismissTooltip();
  };

  if (disabled || !content) {
    return children;
  }

  const arrowClasses = {
    [TooltipPlacement.TOP]:
      'top-full left-1/2 -translate-x-1/2 border-t-line-default border-x-transparent border-b-transparent',
    [TooltipPlacement.BOTTOM]:
      'bottom-full left-1/2 -translate-x-1/2 border-b-line-default border-x-transparent border-t-transparent',
    [TooltipPlacement.LEFT]:
      'left-full top-1/2 -translate-y-1/2 border-l-line-default border-y-transparent border-r-transparent',
    [TooltipPlacement.RIGHT]:
      'right-full top-1/2 -translate-y-1/2 border-r-line-default border-y-transparent border-l-transparent',
  }[effectivePlacement];

  const originClasses = {
    [TooltipPlacement.TOP]: 'origin-bottom',
    [TooltipPlacement.BOTTOM]: 'origin-top',
    [TooltipPlacement.LEFT]: 'origin-right',
    [TooltipPlacement.RIGHT]: 'origin-left',
  }[effectivePlacement];

  const tooltipElement = isVisible ? (
    <div
      id={tooltipId}
      ref={(el) => {
        tooltipRef.current = el ?? undefined;
      }}
      role="tooltip"
      style={
        coords
          ? {
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
            }
          : {
              position: 'fixed',
              top: containerRef.current ? `${containerRef.current.getBoundingClientRect().top}px` : '0px',
              left: containerRef.current ? `${containerRef.current.getBoundingClientRect().left}px` : '0px',
              visibility: 'hidden',
            }
      }
      className={cn(
        'z-tooltip pointer-events-none whitespace-nowrap rounded-compact border border-line-default bg-surface-secondary px-2.5 py-1 text-body-small font-medium text-content-secondary shadow-xl shadow-app-surface/50 transition-[opacity,transform] duration-micro ease-decelerate',
        originClasses,
        coords ? 'opacity-100 scale-100' : 'opacity-0 scale-80',
        className,
      )}
    >
      {content}
      <div className={cn('absolute h-0 w-0 border-4', arrowClasses)} />
    </div>
  ) : undefined;

  const triggerElement = isVisible
    ? React.cloneElement(children, {
        'aria-describedby': children.props['aria-describedby']
          ? `${children.props['aria-describedby']} ${tooltipId}`
          : tooltipId,
      })
    : children;

  return (
    <div
      {...longPressHandlers}
      ref={(el) => {
        containerRef.current = el ?? undefined;
      }}
      className="relative inline-flex items-center"
      onPointerEnter={actionPointerEnter}
      onPointerLeave={actionPointerLeave}
      onFocus={actionFocus}
      onBlur={actionDismiss}
    >
      {triggerElement}
      {tooltipElement &&
        (typeof document !== 'undefined' ? createPortal(tooltipElement, document.body) : tooltipElement)}
    </div>
  );
}
