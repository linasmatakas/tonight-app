import React, { useRef, useCallback } from 'react';

export interface RovingOptionItem<T extends string = string> {
  value: T;
  disabled?: boolean;
}

export interface UseRovingOptionSelectProps<T extends string = string> {
  options: RovingOptionItem<T>[];
  value?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
}

/**
 * Implements WAI-ARIA roving tabindex and arrow-key navigation for option groups (tabs, radiogroups).
 * - Tab lands directly on the active/selected item.
 * - Next Tab exits the group to the next focusable page element.
 * - ArrowLeft/Up and ArrowRight/Down move focus and selection between options.
 */
export const useRovingOptionSelect = <T extends string = string>({
  options,
  value,
  onChange,
  disabled = false,
}: UseRovingOptionSelectProps<T>) => {
  const itemRefs = useRef<(HTMLButtonElement | undefined)[]>([]);

  const enabledList = options
    .map((opt, index) => ({ opt, index }))
    .filter((item) => !item.opt.disabled);

  // Find index of currently selected item among options, if any
  const selectedIndex = options.findIndex((opt) => opt.value === value && !opt.disabled);

  // The roving focus target: selected item if valid & enabled, otherwise the first enabled option
  const activeFocusIndex =
    selectedIndex !== -1
      ? selectedIndex
      : enabledList.length > 0
      ? enabledList[0].index
      : -1;

  const getTabIndex = useCallback(
    (optionValue: T, index: number): number => {
      if (disabled) {
        return -1;
      }
      return index === activeFocusIndex ? 0 : -1;
    },
    [disabled, activeFocusIndex]
  );

  const listenKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (disabled || enabledList.length === 0) {
        return;
      }

      const focusedRefIndex = itemRefs.current.findIndex((el) => el === document.activeElement);
      const currentIdxInEnabled = enabledList.findIndex((item) =>
        item.index === (focusedRefIndex !== -1 ? focusedRefIndex : activeFocusIndex)
      );

      let targetInEnabled = -1;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault();
          targetInEnabled =
            currentIdxInEnabled === -1 || currentIdxInEnabled === enabledList.length - 1
              ? 0
              : currentIdxInEnabled + 1;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          targetInEnabled =
            currentIdxInEnabled <= 0 ? enabledList.length - 1 : currentIdxInEnabled - 1;
          break;
        case 'Home':
          e.preventDefault();
          targetInEnabled = 0;
          break;
        case 'End':
          e.preventDefault();
          targetInEnabled = enabledList.length - 1;
          break;
        default:
          return;
      }

      if (targetInEnabled !== -1) {
        const target = enabledList[targetInEnabled];
        onChange?.(target.opt.value);
        itemRefs.current[target.index]?.focus();
      }
    },
    [disabled, enabledList, activeFocusIndex, onChange]
  );

  return {
    itemRefs,
    getTabIndex,
    listenKeyDown,
  };
};
