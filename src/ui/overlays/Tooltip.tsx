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

const computePlacement = (
  placement: TooltipPlacement | undefined,
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  viewportWidth: number,
  viewportHeight: number,
  padding: number,
  gap: number,
): ResolvedTooltipPlacement => {
  if (!placement || placement === TooltipPlacement.AUTO) {
    const spaceAbove = triggerRect.top;
    const spaceBelow = viewportHeight - triggerRect.bottom;

    if (spaceAbove >= tooltipRect.height + gap + padding) {
      return TooltipPlacement.TOP;
    }
    if (spaceBelow >= tooltipRect.height + gap + padding) {
      return TooltipPlacement.BOTTOM;
    }
    return spaceBelow >= spaceAbove ? TooltipPlacement.BOTTOM : TooltipPlacement.TOP;
  }

  const explicitPlacement: ResolvedTooltipPlacement =
    placement === TooltipPlacement.TOP ||
    placement === TooltipPlacement.BOTTOM ||
    placement === TooltipPlacement.LEFT ||
    placement === TooltipPlacement.RIGHT
      ? placement
      : TooltipPlacement.BOTTOM;

  // Flip placement if requested placement would clip outside viewport
  if (explicitPlacement === TooltipPlacement.TOP && triggerRect.top - tooltipRect.height - gap < padding) {
    return TooltipPlacement.BOTTOM;
  }
  if (
    explicitPlacement === TooltipPlacement.BOTTOM &&
    triggerRect.bottom + tooltipRect.height + gap > viewportHeight - padding
  ) {
    return TooltipPlacement.TOP;
  }
  if (explicitPlacement === TooltipPlacement.LEFT && triggerRect.left - tooltipRect.width - gap < padding) {
    return TooltipPlacement.RIGHT;
  }
  if (
    explicitPlacement === TooltipPlacement.RIGHT &&
    triggerRect.right + tooltipRect.width + gap > viewportWidth - padding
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
  const [effectivePlacement, setEffectivePlacement] = useState<ResolvedTooltipPlacement>(TooltipPlacement.BOTTOM);
  const [coords, setCoords] = useState<{ top: number; left: number }>();

  const containerRef = useRef<HTMLDivElement>(undefined);
  const tooltipRef = useRef<HTMLDivElement>(undefined);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const dismissTooltip = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
    setIsVisible(false);
    setCoords(undefined);
  }, []);

  const updatePosition = useCallback(() => {
    if (!containerRef.current || !tooltipRef.current) {
      return;
    }

    const triggerRect = containerRef.current.getBoundingClientRect();
    if (isRectOffscreen(triggerRect)) {
      dismissTooltip();
      return;
    }

    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const padding = 8; // Margin from viewport edges
    const gap = 8; // Gap between trigger and tooltip

    const targetPlacement = computePlacement(
      placement,
      triggerRect,
      tooltipRect,
      viewportWidth,
      viewportHeight,
      padding,
      gap,
    );

    setEffectivePlacement(targetPlacement);

    let top = 0;
    let left = 0;

    if (targetPlacement === TooltipPlacement.TOP) {
      top = triggerRect.top - tooltipRect.height - gap;
      left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
    } else if (targetPlacement === TooltipPlacement.BOTTOM) {
      top = triggerRect.bottom + gap;
      left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
    } else if (targetPlacement === TooltipPlacement.LEFT) {
      top = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2;
      left = triggerRect.left - tooltipRect.width - gap;
    } else if (targetPlacement === TooltipPlacement.RIGHT) {
      top = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2;
      left = triggerRect.right + gap;
    }

    // Clamp horizontally to stay inside viewport
    if (left < padding) {
      left = padding;
    } else if (left + tooltipRect.width > viewportWidth - padding) {
      left = viewportWidth - tooltipRect.width - padding;
    }

    // Clamp vertically to stay inside viewport
    if (top < padding) {
      top = padding;
    } else if (top + tooltipRect.height > viewportHeight - padding) {
      top = viewportHeight - tooltipRect.height - padding;
    }

    setCoords({ top, left });
  }, [dismissTooltip, placement]);

  useLayoutEffect(() => {
    if (isVisible) {
      updatePosition();
    }
  }, [isVisible, updatePosition]);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    const listenScrollOrResize = () => {
      updatePosition();
    };

    const listenKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVisible(false);
        setCoords(undefined);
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
  }, [isVisible, updatePosition]);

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

  const showImmediate = useCallback(() => {
    setIsVisible(true);
  }, []);

  const { longPressHandlers, cancelLongPress } = useTouchLongPress({
    enabled: !disabled && Boolean(content),
    onPressStart: dismissTooltip,
    onLongPressStart: showImmediate,
    onLongPressEnd: dismissTooltip,
  });

  const scheduleOpen = () => {
    if (disabled || !content) {
      return;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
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
