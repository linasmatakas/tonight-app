import React, { useCallback, useEffect, useRef, useState } from 'react';
import { type CategoryFilter, type FormFieldBinding, SelectableItemVariant } from '#shared/types';
import { Row, SelectableGroup, type SelectableOption } from '#shared/ui';
import { cn } from '#shared/utils/classNames';

const RAIL_SCROLL_EDGE_EPSILON_PX = 2;
const RAIL_SELECTION_OFFSCREEN_MARGIN_PX = 8;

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

function measureRailEdgeState(rail: HTMLElement, selectedEl?: HTMLElement): RailEdgeState {
  const canScrollLeft = rail.scrollLeft > RAIL_SCROLL_EDGE_EPSILON_PX;
  const canScrollRight = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - RAIL_SCROLL_EDGE_EPSILON_PX;

  if (!selectedEl) {
    return { canScrollLeft, canScrollRight, selectedOffLeft: false, selectedOffRight: false };
  }

  const railRect = rail.getBoundingClientRect();
  const selectedRect = selectedEl.getBoundingClientRect();

  if (railRect.width <= 0 || selectedRect.width <= 0) {
    return { canScrollLeft, canScrollRight, selectedOffLeft: false, selectedOffRight: false };
  }

  return {
    canScrollLeft,
    canScrollRight,
    selectedOffLeft: selectedRect.right <= railRect.left + RAIL_SELECTION_OFFSCREEN_MARGIN_PX,
    selectedOffRight: selectedRect.left >= railRect.right - RAIL_SELECTION_OFFSCREEN_MARGIN_PX,
  };
}

interface CategoryFilterRailProps {
  fieldProps: FormFieldBinding<CategoryFilter>;
  options: SelectableOption<CategoryFilter>[];
  isWrappedLayout: boolean;
}

export function CategoryFilterRail({ fieldProps, options, isWrappedLayout }: CategoryFilterRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const activeOptionRef = useRef<HTMLButtonElement | undefined>(undefined);
  const [edgeState, setEdgeState] = useState<RailEdgeState>(INITIAL_RAIL_EDGE_STATE);

  const updateEdgeState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) {
      return;
    }
    const next = measureRailEdgeState(rail, activeOptionRef.current);
    setEdgeState((prev) =>
      prev.canScrollLeft === next.canScrollLeft &&
      prev.canScrollRight === next.canScrollRight &&
      prev.selectedOffLeft === next.selectedOffLeft &&
      prev.selectedOffRight === next.selectedOffRight
        ? prev
        : next,
    );
  }, []);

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

  const listenActiveOptionChange = useCallback(
    (element: HTMLButtonElement | undefined) => {
      activeOptionRef.current = element;
      if (!isWrappedLayout) {
        updateEdgeState();
      }
    },
    [isWrappedLayout, updateEdgeState],
  );

  const listenRailScroll = useCallback(() => {
    updateEdgeState();
  }, [updateEdgeState]);

  const groupNode = (
    <SelectableGroup<CategoryFilter>
      {...fieldProps}
      variant={SelectableItemVariant.CHIP}
      options={options}
      onActiveOptionChange={listenActiveOptionChange}
      wrapperClassName="contents"
      gridClassName="contents"
    />
  );

  if (isWrappedLayout) {
    return (
      <Row wrap sm>
        {groupNode}
      </Row>
    );
  }

  return (
    <div className="relative -mx-1 px-1">
      <div
        ref={railRef}
        onScroll={listenRailScroll}
        className="flex flex-nowrap items-center gap-2 overflow-x-auto scrollbar-hidden px-0.5"
      >
        {groupNode}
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
