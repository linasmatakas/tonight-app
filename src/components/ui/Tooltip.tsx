import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

export interface TooltipProps {
  content: React.ReactNode;
  placement?: TooltipPlacement;
  delayMs?: number;
  disabled?: boolean;
  className?: string;
  usePortal?: boolean;
  children: React.ReactElement;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  placement = 'auto',
  delayMs = 150,
  disabled = false,
  className = '',
  usePortal = false,
  children,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [effectivePlacement, setEffectivePlacement] = useState<'top' | 'bottom' | 'left' | 'right'>('bottom');
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updatePosition = useCallback(() => {
    if (!containerRef.current || !tooltipRef.current) return;

    const triggerRect = containerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const padding = 8; // Margin from viewport edges
    const gap = 8; // Gap between trigger and tooltip

    let targetPlacement: 'top' | 'bottom' | 'left' | 'right' = 'bottom';

    if (placement === 'auto') {
      // If trigger is in the upper part of the viewport or space above is insufficient, prefer bottom
      const spaceAbove = triggerRect.top;
      const spaceBelow = viewportHeight - triggerRect.bottom;

      if (spaceAbove >= tooltipRect.height + gap + padding) {
        targetPlacement = 'top';
      } else if (spaceBelow >= tooltipRect.height + gap + padding) {
        targetPlacement = 'bottom';
      } else {
        targetPlacement = spaceBelow >= spaceAbove ? 'bottom' : 'top';
      }
    } else {
      targetPlacement = placement as 'top' | 'bottom' | 'left' | 'right';

      // Flip placement if requested placement would clip outside viewport
      if (targetPlacement === 'top' && triggerRect.top - tooltipRect.height - gap < padding) {
        targetPlacement = 'bottom';
      } else if (targetPlacement === 'bottom' && triggerRect.bottom + tooltipRect.height + gap > viewportHeight - padding) {
        targetPlacement = 'top';
      } else if (targetPlacement === 'left' && triggerRect.left - tooltipRect.width - gap < padding) {
        targetPlacement = 'right';
      } else if (targetPlacement === 'right' && triggerRect.right + tooltipRect.width + gap > viewportWidth - padding) {
        targetPlacement = 'left';
      }
    }

    setEffectivePlacement(targetPlacement);

    let top = 0;
    let left = 0;

    if (targetPlacement === 'top') {
      top = triggerRect.top - tooltipRect.height - gap;
      left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
    } else if (targetPlacement === 'bottom') {
      top = triggerRect.bottom + gap;
      left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
    } else if (targetPlacement === 'left') {
      top = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2;
      left = triggerRect.left - tooltipRect.width - gap;
    } else if (targetPlacement === 'right') {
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
  }, [placement]);

  useLayoutEffect(() => {
    if (isVisible) {
      updatePosition();
    }
  }, [isVisible, updatePosition]);

  useEffect(() => {
    if (!isVisible) return;

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isVisible, updatePosition]);

  const handleMouseEnter = () => {
    if (disabled || !content) return;
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delayMs);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
    setCoords(null);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (disabled || !content) {
    return children;
  }

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-zinc-800 border-x-transparent border-b-transparent',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-zinc-800 border-x-transparent border-t-transparent',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-zinc-800 border-y-transparent border-r-transparent',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-zinc-800 border-y-transparent border-l-transparent',
  }[effectivePlacement];

  const tooltipElement = isVisible ? (
    <div
      ref={tooltipRef}
      role="tooltip"
      style={
        coords
          ? {
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999,
            }
          : {
              position: 'fixed',
              top: '-9999px',
              left: '-9999px',
              zIndex: 9999,
              visibility: 'hidden',
            }
      }
      className={`pointer-events-none whitespace-nowrap rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 shadow-xl shadow-black/60 transition-opacity duration-100 ${
        coords ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    >
      {content}
      <div className={`absolute h-0 w-0 border-4 ${arrowClasses}`} />
    </div>
  ) : null;

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
    >
      {children}
      {tooltipElement && (usePortal || typeof document !== 'undefined' ? createPortal(tooltipElement, document.body) : tooltipElement)}
    </div>
  );
};

