import React from 'react';
import { Building2, Clock, Globe, Home, LayoutGrid, Map as MapIcon, Sparkles, TrendingUp } from 'lucide-react';
import {
  ALL_FILTER,
  type ActivityCategory,
  type AllFilter,
  type CategoryMeta,
  FeedSortOrder,
  FeedViewMode,
  IconSize,
  IconTone,
  PlanScope,
  ScopeFilter,
  SCOPE_FILTERS,
} from '#shared/types';
import { getCategoriesForScope } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { Icon, type IconComponent, type SegmentedControlOption, type SelectableOption } from '#shared/ui';

interface ScopeDescriptor {
  icon: IconComponent;
  filterLabel: string;
  modalLabel?: string;
  modalTone?: IconTone;
  accentColor?: string;
  feedHeading?: string;
}

const SCOPE_DESCRIPTORS: Record<ScopeFilter, ScopeDescriptor> = {
  [ScopeFilter.HOME]: {
    icon: Home,
    filterLabel: 'At Home',
    modalLabel: 'At Home',
    modalTone: IconTone.WARNING,
    accentColor: 'border-warning-line bg-warning-surface ring-1 ring-warning-line text-warning-content',
    feedHeading: '🏡 At Home & Staying In Tonight',
  },
  [ScopeFilter.CITY]: {
    icon: Building2,
    filterLabel: 'City',
    modalLabel: 'In the City',
    modalTone: IconTone.ACCENT,
    accentColor: 'border-accent-line bg-accent-surface ring-1 ring-accent-line text-accent-content',
  },
  [ScopeFilter.WORLDWIDE]: {
    icon: Globe,
    filterLabel: 'Worldwide',
    feedHeading: 'Worldwide Tonight Feed',
  },
};

const PLAN_TO_SCOPE_FILTER: Record<PlanScope, ScopeFilter> = {
  [PlanScope.HOME]: ScopeFilter.HOME,
  [PlanScope.CITY]: ScopeFilter.CITY,
};

const PLAN_SCOPES: readonly PlanScope[] = [PlanScope.HOME, PlanScope.CITY];

export const ALL_CATEGORY_FILTER_OPTION: SelectableOption<AllFilter> = {
  value: ALL_FILTER,
  label: 'All Ideas',
  accentColor: 'border-accent-fill bg-accent-surface text-accent-content neon-glow-accent-sm font-semibold',
};

export function buildCategorySelectableOption(cat: CategoryMeta): SelectableOption<ActivityCategory> {
  return {
    value: cat.id,
    icon: <Icon icon={getCategoryIcon(cat.iconName)} size={IconSize.XS} className={cat.iconColor} />,
    label: cat.name,
    accentColor: cat.accentColor,
  };
}

export function buildCategoryOptionsForScope(scope?: ScopeFilter | PlanScope): SelectableOption<ActivityCategory>[] {
  return getCategoriesForScope(scope).map(buildCategorySelectableOption);
}

/**
 * Shared scope tiles for activity creation (`At Home` / `In the City`).
 */
export const PLAN_SCOPE_OPTIONS: SelectableOption<PlanScope>[] = PLAN_SCOPES.map((planScope) => {
  const meta = SCOPE_DESCRIPTORS[PLAN_TO_SCOPE_FILTER[planScope]];
  return {
    value: planScope,
    label: meta.modalLabel ?? meta.filterLabel,
    icon: <Icon icon={meta.icon} size={IconSize.MD} tone={meta.modalTone ?? IconTone.ACCENT} />,
    accentColor: meta.accentColor,
  };
});

/**
 * Maps shared scope metadata into filter toolbar segments with live city name.
 */
export function buildFeedScopeOptions(cityName: string): SegmentedControlOption<ScopeFilter>[] {
  return SCOPE_FILTERS.map((scope) => {
    const meta = SCOPE_DESCRIPTORS[scope];
    return {
      value: scope,
      label: scope === ScopeFilter.CITY ? cityName : meta.filterLabel,
      icon: <Icon icon={meta.icon} size={IconSize.SM} />,
    };
  });
}

/**
 * Resolves the feed summary heading from the shared scope descriptor table.
 */
export function getFeedScopeHeading(scope: ScopeFilter, cityName: string): string {
  if (scope === ScopeFilter.CITY) {
    return `Happening in ${cityName}`;
  }
  return SCOPE_DESCRIPTORS[scope].feedHeading ?? cityName;
}

interface FilterSegmentData<TValue extends string> {
  value: TValue;
  label: string;
  icon: IconComponent;
  tone?: IconTone;
}

const FEED_SORT_DATA: readonly FilterSegmentData<FeedSortOrder>[] = [
  {
    value: FeedSortOrder.TRENDING,
    label: 'Trending',
    icon: TrendingUp,
    tone: IconTone.ACCENT_SECONDARY,
  },
  { value: FeedSortOrder.NEWEST, label: 'Newest', icon: Sparkles, tone: IconTone.ACCENT },
  { value: FeedSortOrder.TIME_SLOT, label: 'Time', icon: Clock, tone: IconTone.ACCENT },
];

const FEED_VIEW_DATA: readonly FilterSegmentData<FeedViewMode>[] = [
  { value: FeedViewMode.GRID, label: 'Cards', icon: LayoutGrid, tone: IconTone.ACCENT },
  { value: FeedViewMode.MAP, label: 'Tonight Map', icon: MapIcon, tone: IconTone.ACCENT_SECONDARY },
];

function mapSegmentOptions<TValue extends string>(
  items: readonly FilterSegmentData<TValue>[],
): SegmentedControlOption<TValue>[] {
  return items.map((item) => ({
    value: item.value,
    label: item.label,
    icon: <Icon icon={item.icon} size={IconSize.SM} tone={item.tone} />,
  }));
}

export const FEED_SORT_OPTIONS: SegmentedControlOption<FeedSortOrder>[] = mapSegmentOptions(FEED_SORT_DATA);

export function buildFeedViewOptions(compact = false): SegmentedControlOption<FeedViewMode>[] {
  return mapSegmentOptions(
    compact
      ? FEED_VIEW_DATA.map((item) => (item.value === FeedViewMode.MAP ? { ...item, label: 'Map' } : item))
      : FEED_VIEW_DATA,
  );
}
