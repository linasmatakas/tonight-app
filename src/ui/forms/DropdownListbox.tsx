import React, { useState, useLayoutEffect, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Label } from './Label';
import { LabelAsTag, LabelVariant, LabelSize } from '#shared/types';
import { ANIMATION_DURATION, ANIMATION_SCALE, ANIMATION_EASING } from '#shared/utils/animations';
import { cn } from '#shared/utils/classNames';

export interface DropdownListboxProps {
  id?: string;
  listboxId: string;
  isOpen: boolean;
  panelRef?: React.RefObject<HTMLDivElement | undefined>;
  anchorRef: React.RefObject<HTMLElement | undefined>;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  headerLabel?: string;
  statusBanner?: React.ReactNode;
  emptyStateMessage?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export interface DropdownOptionItemProps {
  key?: React.Key;
  id: string;
  itemRef?: (el: HTMLButtonElement | undefined) => void;
  isSelected?: boolean;
  isHighlighted?: boolean;
  disabled?: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared floating popover container for dropdown menus (Autocomplete, Select).
 * Supports rendering on a separate DOM layer (React portal into document.body)
 * with fixed viewport positioning to break completely out of modal overflow restraints,
 * and leaves position coordinates un-animated for zero-lag, instant scroll tracking.
 */
export function DropdownListbox({
  listboxId,
  isOpen,
  panelRef,
  anchorRef,
  ariaLabel,
  ariaLabelledBy,
  headerLabel,
  statusBanner,
  emptyStateMessage,
  className = '',
  children,
}: DropdownListboxProps): React.ReactElement | undefined {
  const [coords, setCoords] = useState<
    | {
        top?: number;
        bottom?: number;
        left: number;
        width: number;
        placement: 'top' | 'bottom';
      }
    | undefined
  >(undefined);

  const lockedPlacementRef = useRef<'top' | 'bottom'>('bottom');
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const getPositionCoords = useCallback(() => {
    if (!anchorRef.current) {
      return undefined;
    }
    const rect = anchorRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const estimatedHeight = 260;

    const placement: 'top' | 'bottom' = spaceBelow < estimatedHeight && spaceAbove > spaceBelow ? 'top' : 'bottom';

    return {
      top: placement === 'bottom' ? rect.bottom + 6 : undefined,
      bottom: placement === 'top' ? window.innerHeight - rect.top + 6 : undefined,
      left: rect.left,
      width: rect.width,
      placement,
    };
  }, [anchorRef]);

  // Directly update DOM element style on scroll to eliminate React state latency and post-scroll movement
  const updatePosition = useCallback(() => {
    if (!anchorRef?.current || !panelRef?.current) {
      return;
    }
    const rect = anchorRef.current.getBoundingClientRect();
    const placement = lockedPlacementRef.current;
    const panel = panelRef.current;

    if (placement === 'bottom') {
      panel.style.top = `${rect.bottom + 6}px`;
      panel.style.bottom = 'auto';
    } else {
      panel.style.bottom = `${window.innerHeight - rect.top + 6}px`;
      panel.style.top = 'auto';
    }
    panel.style.left = `${rect.left}px`;
    panel.style.width = `${rect.width}px`;
  }, [anchorRef, panelRef]);

  // Synchronously compute initial position on mount / open and update on scroll/resize
  useLayoutEffect(() => {
    if (!isOpen) {
      panelRef?.current?.removeAttribute('role');
      return;
    }

    panelRef?.current?.setAttribute('role', 'listbox');

    const initialCoords = getPositionCoords();
    if (initialCoords) {
      lockedPlacementRef.current = initialCoords.placement;
      setCoords(initialCoords);
    }

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, getPositionCoords, updatePosition, panelRef]);

  const actionExitComplete = useCallback(() => {
    if (!isOpenRef.current) {
      setCoords(undefined);
    }
  }, []);

  const setPanelRef = useCallback<React.RefCallback<HTMLDivElement>>(
    (el) => {
      if (panelRef) {
        (panelRef as React.MutableRefObject<HTMLDivElement | undefined>).current = el ?? undefined;
      }
    },
    [panelRef],
  );

  // Wait for useLayoutEffect to measure anchorRef before painting the portal
  if (!coords) {
    return undefined;
  }

  const placement = coords.placement;
  const hasChildren = React.Children.toArray(children).length > 0;
  const enterOffsetY = placement === 'top' ? 14 : -14;
  const exitOffsetY = placement === 'top' ? 10 : -10;

  const content = (
    <AnimatePresence onExitComplete={actionExitComplete}>
      {isOpen && (
        <motion.div
          key={listboxId}
          id={listboxId}
          ref={setPanelRef}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          initial={{ opacity: 0, scale: ANIMATION_SCALE.ACCENT, y: enterOffsetY }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
            transition: { duration: ANIMATION_DURATION.PANEL, ease: ANIMATION_EASING.DECELERATE },
          }}
          exit={{
            opacity: 0,
            scale: ANIMATION_SCALE.ACCENT,
            y: exitOffsetY,
            pointerEvents: 'none',
            transition: { duration: ANIMATION_DURATION.MICRO, ease: ANIMATION_EASING.ACCELERATE },
          }}
          style={{
            position: 'fixed',
            zIndex: 'var(--z-dropdown)',
            top: coords.top !== undefined ? `${coords.top}px` : undefined,
            bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            transformOrigin: placement === 'top' ? 'bottom center' : 'top center',
          }}
          className={cn(
            'fixed z-dropdown max-h-72 overflow-y-auto rounded-surface border border-line-default bg-surface-primary p-1.5 shadow-2xl',
            className,
          )}
        >
          {headerLabel && (
            <Label
              as={LabelAsTag.DIV}
              variant={LabelVariant.UPPERCASE_MUTED}
              size={LabelSize.TWO_XS}
              className="px-2.5 py-1.5 border-b border-line-subtle mb-1"
            >
              <span>{headerLabel}</span>
            </Label>
          )}

          {statusBanner}

          {hasChildren
            ? children
            : emptyStateMessage && <div className="p-3 text-center text-body-muted">{emptyStateMessage}</div>}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }

  return content;
}

/**
 * Standardized option row item for dropdown popovers.
 */
export function DropdownOptionItem({
  id,
  itemRef,
  isSelected = false,
  isHighlighted = false,
  disabled = false,
  onClick,
  onMouseEnter,
  children,
  className = '',
}: DropdownOptionItemProps): React.ReactElement {
  let optionStateClass = 'text-content-secondary hover:bg-surface-secondary';
  if (isHighlighted) {
    optionStateClass = 'bg-accent-surface text-content-primary border border-accent-line';
  } else if (isSelected) {
    optionStateClass = 'bg-surface-secondary text-accent-content';
  }

  return (
    <button
      id={id}
      ref={itemRef ? (el) => itemRef(el || undefined) : undefined}
      type="button"
      role="option"
      tabIndex={-1}
      aria-selected={isSelected}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={cn(
        'flex w-full items-center justify-between gap-2 rounded-control px-3 py-2 text-left cursor-pointer transition text-body-small',
        optionStateClass,
        disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
        className,
      )}
    >
      {children}
    </button>
  );
}
