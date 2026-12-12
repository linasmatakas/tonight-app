import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useEscapeLayer } from './useEscapeLayer';

export interface UseDropdownListboxOptions {
  optionsCount: number;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelectIndex?: (index: number) => void;
  isOptionDisabled?: (index: number) => boolean;
  disabled?: boolean;
  closeOnSelect?: boolean;
  /** Whether Space key should trigger selection (true for Select button, false for text input Autocomplete) */
  selectOnSpace?: boolean;
  /** Initial selected index to highlight when opening */
  initialSelectedIndex?: number;
}

export interface UseDropdownListboxReturn {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  highlightedIndex: number;
  setHighlightedIndex: React.Dispatch<React.SetStateAction<number>>;
  safeHighlightedIndex: number;
  containerRef: React.RefObject<HTMLDivElement | undefined>;
  panelRef: React.RefObject<HTMLDivElement | undefined>;
  itemRefs: React.MutableRefObject<(HTMLButtonElement | undefined)[]>;
  listenKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  actionSelectIndex: (index: number) => void;
  actionHoverIndex: (index: number) => () => void;
}

/**
 * Universal hook for listbox popovers (Select, Autocomplete) providing:
 * - Controlled/uncontrolled open state
 * - Roving highlighted index with auto-scroll and disabled option skipping
 * - Keyboard navigation (ArrowDown, ArrowUp, Enter, Space, Escape, Tab, Home, End)
 * - Safe click-outside dismissal across trigger and portaled panel (active only when open)
 */
export function useDropdownListbox({
  optionsCount,
  isOpen: externalIsOpen,
  onOpenChange,
  onSelectIndex,
  isOptionDisabled,
  disabled = false,
  closeOnSelect = true,
  selectOnSpace = false,
  initialSelectedIndex = 0,
}: UseDropdownListboxOptions): UseDropdownListboxReturn {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

  const setIsOpen = useCallback(
    (open: boolean) => {
      if (onOpenChange) {
        onOpenChange(open);
      } else {
        setInternalIsOpen(open);
      }
    },
    [onOpenChange],
  );

  const [highlightedIndex, setHighlightedIndex] = useState(initialSelectedIndex);
  const containerRef = useRef<HTMLDivElement | undefined>(undefined);
  const panelRef = useRef<HTMLDivElement | undefined>(undefined);
  const itemRefs = useRef<(HTMLButtonElement | undefined)[]>([]);

  const findFirstEnabledIndex = useCallback((): number => {
    if (optionsCount <= 0 || !isOptionDisabled) {
      return 0;
    }
    for (let i = 0; i < optionsCount; i++) {
      if (!isOptionDisabled(i)) {
        return i;
      }
    }
    return 0;
  }, [optionsCount, isOptionDisabled]);

  const findLastEnabledIndex = useCallback((): number => {
    if (optionsCount <= 0) {
      return 0;
    }
    if (!isOptionDisabled) {
      return optionsCount - 1;
    }
    for (let i = optionsCount - 1; i >= 0; i--) {
      if (!isOptionDisabled(i)) {
        return i;
      }
    }
    return 0;
  }, [optionsCount, isOptionDisabled]);

  const getSteppedEnabledIndex = useCallback(
    (currentIndex: number, step: 1 | -1): number => {
      if (optionsCount <= 0) {
        return 0;
      }
      if (!isOptionDisabled) {
        if (step === 1) {
          return currentIndex < optionsCount - 1 ? currentIndex + 1 : 0;
        }
        return currentIndex > 0 ? currentIndex - 1 : optionsCount - 1;
      }
      for (let offset = 1; offset <= optionsCount; offset++) {
        const candidate = (((currentIndex + step * offset) % optionsCount) + optionsCount) % optionsCount;
        if (!isOptionDisabled(candidate)) {
          return candidate;
        }
      }
      return currentIndex;
    },
    [optionsCount, isOptionDisabled],
  );

  // Reset or align highlighted index when options change or dropdown opens
  useEffect(() => {
    if (isOpen) {
      const isInitialValid =
        initialSelectedIndex >= 0 &&
        initialSelectedIndex < optionsCount &&
        (!isOptionDisabled || !isOptionDisabled(initialSelectedIndex));
      setHighlightedIndex(isInitialValid ? initialSelectedIndex : findFirstEnabledIndex());
    }
  }, [isOpen, initialSelectedIndex, optionsCount, isOptionDisabled, findFirstEnabledIndex]);

  const safeHighlightedIndex = optionsCount > 0 ? Math.min(Math.max(0, highlightedIndex), optionsCount - 1) : 0;

  // Handle click outside container and portaled panel to close popover when open
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const listenClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current && containerRef.current.contains(target);
      const inPanel = panelRef.current && panelRef.current.contains(target);
      if (!inContainer && !inPanel) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', listenClickOutside);
    return () => {
      document.removeEventListener('mousedown', listenClickOutside);
    };
  }, [isOpen, setIsOpen]);

  useEscapeLayer(isOpen && !disabled, () => {
    setIsOpen(false);
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && containerRef.current?.contains(activeEl)) {
      activeEl.blur();
    }
  });

  // Automatically scroll highlighted option into view
  useEffect(() => {
    if (isOpen && itemRefs.current[safeHighlightedIndex]) {
      itemRefs.current[safeHighlightedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'auto',
      });
    }
  }, [safeHighlightedIndex, isOpen]);

  const actionSelectIndex = useCallback(
    (index: number) => {
      if (disabled || (isOptionDisabled && isOptionDisabled(index))) {
        return;
      }
      if (onSelectIndex && index >= 0 && index < optionsCount) {
        onSelectIndex(index);
      }
      if (closeOnSelect) {
        setIsOpen(false);
      }
    },
    [disabled, isOptionDisabled, onSelectIndex, optionsCount, closeOnSelect, setIsOpen],
  );

  const actionHoverIndex = useCallback(
    (idx: number) => () => {
      if (!isOptionDisabled || !isOptionDisabled(idx)) {
        setHighlightedIndex(idx);
      }
    },
    [isOptionDisabled],
  );

  const listenKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (disabled) {
      return;
    }

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || (selectOnSpace && e.key === ' ')) {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => getSteppedEnabledIndex(prev, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => getSteppedEnabledIndex(prev, -1));
        break;
      case 'Home':
        e.preventDefault();
        setHighlightedIndex(findFirstEnabledIndex());
        break;
      case 'End':
        e.preventDefault();
        setHighlightedIndex(findLastEnabledIndex());
        break;
      case 'Enter':
        e.preventDefault();
        actionSelectIndex(safeHighlightedIndex);
        break;
      case ' ':
        if (selectOnSpace) {
          e.preventDefault();
          actionSelectIndex(safeHighlightedIndex);
        }
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

  return {
    isOpen,
    setIsOpen,
    highlightedIndex,
    setHighlightedIndex,
    safeHighlightedIndex,
    containerRef,
    panelRef,
    itemRefs,
    listenKeyDown,
    actionSelectIndex,
    actionHoverIndex,
  };
}
