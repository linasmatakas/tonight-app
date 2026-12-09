import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFormFieldProps } from '#shared/hooks/ui';
import {
  ALL_FILTER,
  type ActivityCategory,
  type FormFieldBindingProps,
  SelectableItemRole,
  SelectableItemVariant,
} from '#shared/types';
import { SelectableItem, type SelectableOption } from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import { ALL_CATEGORY_FILTER_OPTION } from './scopeOptions';

const RAIL_SCROLL_EDGE_EPSILON_PX = 2;
const RAIL_SELECTION_OFFSCREEN_MARGIN_PX = 8;
const CATEGORY_CHIP_CLASS = 'px-2 py-1 gap-1 text-micro md:text-body-small';

interface RailEdgeState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  selectedOffLeft: boolean;
  selectedOffRight: boolean;
}

const INITIAL_RAIL_EDGE_STATE: RailEdgeState = {
  canScrollLeft: false,
  canScrollRight: false,
  selectedOffLeft: false,
  selectedOffRight: false,
};

function measureRailEdgeState(rail: HTMLElement, selectedEls: readonly HTMLButtonElement[]): RailEdgeState {
  const canScrollLeft = rail.scrollLeft > RAIL_SCROLL_EDGE_EPSILON_PX;
  const canScrollRight = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - RAIL_SCROLL_EDGE_EPSILON_PX;

  if (selectedEls.length === 0) {
    return { canScrollLeft, canScrollRight, selectedOffLeft: false, selectedOffRight: false };
  }

  const railRect = rail.getBoundingClientRect();
  if (railRect.width <= 0) {
    return { canScrollLeft, canScrollRight, selectedOffLeft: false, selectedOffRight: false };
  }

  let selectedOffLeft = false;
  let selectedOffRight = false;

  for (const el of selectedEls) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) {
      continue;
    }
    if (rect.right <= railRect.left + RAIL_SELECTION_OFFSCREEN_MARGIN_PX) {
      selectedOffLeft = true;
    }
    if (rect.left >= railRect.right - RAIL_SELECTION_OFFSCREEN_MARGIN_PX) {
      selectedOffRight = true;
    }
  }

  return { canScrollLeft, canScrollRight, selectedOffLeft, selectedOffRight };
}

interface CategoryFilterRailProps extends FormFieldBindingProps<ActivityCategory[]> {
  options: SelectableOption<ActivityCategory>[];
  isWrappedLayout: boolean;
}

export function CategoryFilterRail(props: CategoryFilterRailProps) {
  const { restProps } = useFormFieldProps(props);
  const { options, isWrappedLayout, value: selectedCategories = [], disabled, onChange } = restProps;

  const railRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const selectedKey = selectedCategories.join(',');
  const [edgeState, setEdgeState] = useState<RailEdgeState>(INITIAL_RAIL_EDGE_STATE);

  const updateEdgeState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) {
      return;
    }
    const activeIds = selectedKey ? selectedKey.split(',') : [ALL_FILTER];
    const selectedEls = activeIds
      .map((id) => chipRefs.current.get(id))
      .filter((el): el is HTMLButtonElement => Boolean(el));
    const next = measureRailEdgeState(rail, selectedEls);
    setEdgeState((prev) =>
      prev.canScrollLeft === next.canScrollLeft &&
      prev.canScrollRight === next.canScrollRight &&
      prev.selectedOffLeft === next.selectedOffLeft &&
      prev.selectedOffRight === next.selectedOffRight
        ? prev
        : next,
    );
  }, [selectedKey]);

  useEffect(() => {
    if (isWrappedLayout) {
      return;
    }
    const rail = railRef.current;
    if (!rail) {
      return;
    }

    const frameId = requestAnimationFrame(updateEdgeState);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateEdgeState) : undefined;
    resizeObserver?.observe(rail);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
    };
  }, [isWrappedLayout, options, updateEdgeState]);

  const listenRailScroll = useCallback(() => {
    updateEdgeState();
  }, [updateEdgeState]);

  const actionSelectAll = () => {
    if (disabled || selectedCategories.length === 0) {
      return;
    }
    onChange?.([]);
  };

  const actionToggleCategory = (category: ActivityCategory) => () => {
    if (disabled) {
      return;
    }
    const next = selectedCategories.includes(category)
      ? selectedCategories.filter((item) => item !== category)
      : [...selectedCategories, category];
    onChange?.(next);
  };

  const isAllSelected = selectedCategories.length === 0;

  const chipsNode = (
    <div role="group" aria-label="Filter by categories" className="contents">
      <SelectableItem
        ref={(el) => {
          if (el) {
            chipRefs.current.set(ALL_FILTER, el);
          } else {
            chipRefs.current.delete(ALL_FILTER);
          }
        }}
        variant={SelectableItemVariant.CHIP}
        role={SelectableItemRole.CHECKBOX}
        isSelected={isAllSelected}
        disabled={disabled}
        onClick={actionSelectAll}
        label={ALL_CATEGORY_FILTER_OPTION.label}
        accentColor={ALL_CATEGORY_FILTER_OPTION.accentColor}
        title="Show all categories"
        className={CATEGORY_CHIP_CLASS}
      />

      {options.map((option) => (
        <SelectableItem
          key={option.value}
          ref={(el) => {
            if (el) {
              chipRefs.current.set(option.value, el);
            } else {
              chipRefs.current.delete(option.value);
            }
          }}
          variant={SelectableItemVariant.CHIP}
          role={SelectableItemRole.CHECKBOX}
          isSelected={selectedCategories.includes(option.value)}
          disabled={Boolean(disabled || option.disabled)}
          onClick={actionToggleCategory(option.value)}
          label={option.label}
          icon={option.icon}
          badge={option.badge}
          accentColor={option.accentColor}
          title={option.title}
          className={CATEGORY_CHIP_CLASS}
        />
      ))}
    </div>
  );

  if (isWrappedLayout) {
    return <div className="flex flex-wrap items-center gap-1.5">{chipsNode}</div>;
  }

  return (
    <div className="relative -mx-1 px-1">
      <div
        ref={railRef}
        onScroll={listenRailScroll}
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto scrollbar-hidden px-0.5"
      >
        {chipsNode}
      </div>

      {(edgeState.canScrollLeft || edgeState.selectedOffLeft) && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 w-9 transition-colors duration-200 bg-gradient-to-r to-transparent',
            edgeState.selectedOffLeft ? 'from-accent-fill/45 via-accent-line/25' : 'from-surface-primary',
          )}
        />
      )}

      {(edgeState.canScrollRight || edgeState.selectedOffRight) && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 w-9 transition-colors duration-200 bg-gradient-to-l to-transparent',
            edgeState.selectedOffRight ? 'from-accent-fill/45 via-accent-line/25' : 'from-surface-primary',
          )}
        />
      )}
    </div>
  );
}
