import React, { useEffect, useMemo } from 'react';
import { Clock, History, Search, X } from 'lucide-react';
import { useDebouncedValue } from '#shared/hooks/useDebouncedValue';
import { useAppForm, useFormSync } from '#shared/hooks/ui';
import { useViewport } from '#shared/store/ui';
import { feedFilterFormSchema, type FeedFilterFormValues } from '#shared/schemas/routes';
import { requireAuth, useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { getCategoriesForScope } from '#shared/data/categories';
import {
  type ActivityCategory,
  AuthPromptReason,
  BadgeSize,
  BadgeVariant,
  ButtonSize,
  ButtonVariant,
  FeedSortOrder,
  FeedTimeWindow,
  FeedViewMode,
  IconSize,
  IconTone,
  ScopeFilter,
  SegmentedControlRole,
  SegmentedControlSize,
  SelectableItemRole,
  SelectableItemVariant,
} from '#shared/types';
import {
  Badge,
  Divider,
  Form,
  Icon,
  IconButton,
  InputField,
  Row,
  SegmentedControl,
  SelectableItem,
  Stack,
} from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import { CategoryFilterRail } from './CategoryFilterRail';
import {
  buildCategoryFilterOption,
  buildFeedScopeOptions,
  buildFeedViewOptions,
  FEED_SORT_OPTIONS,
  FEED_TIME_WINDOW_OPTIONS,
  getFeedScopeHeading,
} from './scopeOptions';
import { useFeedFilters } from './useFeedFilters';

const SEARCH_DEBOUNCE_MS = 250;

function isTrimmedQueryEqual(liveValue: string, externalValue: string): boolean {
  return liveValue.trim() === externalValue;
}

function areCategoryListsEqual(live: readonly ActivityCategory[], external: readonly ActivityCategory[]): boolean {
  return live.length === external.length && live.every((item, idx) => item === external[idx]);
}

export interface ScopeFilterBarProps {
  activitiesCount: number;
}

export function ScopeFilterBar({ activitiesCount }: ScopeFilterBarProps) {
  const user = useAuth((s) => s.user);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { filters, updateFilters } = useFeedFilters();

  const handleValuesChange = (changed: Partial<FeedFilterFormValues>, allValues: FeedFilterFormValues) => {
    if ('q' in changed && Object.keys(changed).length === 1) {
      return;
    }
    updateFilters({ ...changed, q: allValues.q });
  };

  const form = useAppForm<FeedFilterFormValues>({
    schema: feedFilterFormSchema,
    defaultValues: filters,
    onValuesChange: handleValuesChange,
  });

  useFormSync(form, filters, {
    isEqual: { q: isTrimmedQueryEqual, categories: areCategoryListsEqual },
  });

  const activeScope = form.useFieldValue('scope');
  const activeSearch = form.useFieldValue('q');
  const activePast = form.useFieldValue('past');
  const activeUnpinned = form.useFieldValue('unpinned');
  const activeView = form.useFieldValue('view');
  const isMapView = activeView === FeedViewMode.MAP;
  const debouncedSearch = useDebouncedValue(activeSearch, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (debouncedSearch === activeSearch && debouncedSearch.trim() !== filters.q) {
      updateFilters({ q: debouncedSearch });
    }
  }, [activeSearch, debouncedSearch, filters.q, updateFilters]);

  const isMobile = useViewport((s) => s.isMobile);
  const isDesktop = useViewport((s) => s.isDesktop);

  const isHomeScope = activeScope === ScopeFilter.HOME;
  const cityTabLabel = selectedCity ? selectedCity.city : 'My City';
  const cityTabTitle = !user ? 'Sign in to filter tonight’s plans by your city' : undefined;
  const scopeOptions = useMemo(
    () => buildFeedScopeOptions(cityTabLabel, isMapView, cityTabTitle),
    [cityTabLabel, isMapView, cityTabTitle],
  );
  const viewOptions = useMemo(() => buildFeedViewOptions(isMobile, isHomeScope), [isMobile, isHomeScope]);
  const categoryOptions = useMemo(
    () => getCategoriesForScope(activeScope).map(buildCategoryFilterOption),
    [activeScope],
  );

  const actionScopeChange = (newScope: ScopeFilter) => {
    const validIds = new Set(getCategoriesForScope(newScope).map((c) => c.id));
    const currentCategories = form.getValue('categories');
    const filtered = currentCategories.filter((c) => validIds.has(c));
    if (filtered.length !== currentCategories.length) {
      form.resetDependentFields({ categories: filtered });
    }
  };

  const scopeField = form.getField('scope', { onCustomChange: actionScopeChange });

  const actionSelectScope = async (nextScope: ScopeFilter) => {
    if (nextScope === ScopeFilter.CITY && !(await requireAuth(AuthPromptReason.GENERAL))) {
      return;
    }
    scopeField.onChange(nextScope);
  };

  const actionClearSearch = () => {
    form.setValue('q', '');
  };

  const actionSubmitFilters = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const currentSearch = form.getValue('q');
    if (currentSearch.trim() !== filters.q) {
      updateFilters({ q: currentSearch });
    }
  };

  const pastField = form.getField('past');
  const actionTogglePast = () => {
    pastField.onChange(!activePast);
  };

  const actionClearUnpinned = () => {
    form.setValue('unpinned', false);
  };

  const utilityControlSize = isMobile ? SegmentedControlSize.XS : SegmentedControlSize.SM;

  const searchInputNode = (
    <div className="w-full lg:w-64 xl:w-72 lg:shrink-0">
      <InputField
        {...form.getField('q')}
        type="text"
        aria-label="Search plans, venues, vibes"
        placeholder="Search plans, venues, vibes..."
        leftElement={<Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />}
        rightElement={
          activeSearch ? (
            <IconButton
              icon={<Icon icon={X} size={IconSize.SM} />}
              aria-label="Clear search"
              size={ButtonSize.XS}
              variant={ButtonVariant.GHOST}
              onClick={actionClearSearch}
            />
          ) : undefined
        }
      />
    </div>
  );

  const sortControlNode = (
    <div title={isMapView ? 'Sorting applies to list view' : undefined}>
      <SegmentedControl<FeedSortOrder>
        {...form.getField('sort')}
        disabled={isMapView}
        aria-label="Sort activities"
        options={FEED_SORT_OPTIONS}
        size={utilityControlSize}
      />
    </div>
  );

  const viewControlNode = (
    <SegmentedControl<FeedViewMode>
      {...form.getField('view')}
      size={utilityControlSize}
      role={SegmentedControlRole.TABLIST}
      aria-label="Feed display view"
      options={viewOptions}
    />
  );

  const timeWindowControlNode = (
    <SegmentedControl<FeedTimeWindow>
      {...form.getField('timeWindow')}
      size={utilityControlSize}
      role={SegmentedControlRole.RADIOGROUP}
      aria-label="Filter by tonight time window"
      options={FEED_TIME_WINDOW_OPTIONS}
      fullWidth={isMobile}
      wrapperClassName={cn(isMobile && 'w-full')}
    />
  );

  let pastToggleLabel = 'Include past night';
  if (isMobile) {
    pastToggleLabel = 'Past';
  } else if (activePast) {
    pastToggleLabel = 'Showing Past';
  }

  const pastToggleNode = (
    <SelectableItem
      role={SelectableItemRole.CHECKBOX}
      variant={SelectableItemVariant.CHIP}
      isSelected={activePast}
      onClick={actionTogglePast}
      icon={<Icon icon={History} size={IconSize.XS} />}
      label={pastToggleLabel}
      title={activePast ? 'Hide past archived plans' : 'Show past plans'}
      className={cn('rounded-full py-0.5 text-micro', isMobile && 'shrink-0')}
      accentColor="bg-warning-surface border-warning-line text-warning-content hover:border-warning-fill"
    />
  );

  const renderRightControls = (): React.ReactNode => {
    if (isMobile) {
      return pastToggleNode;
    }
    if (isDesktop) {
      return (
        <Row wrap sm>
          {timeWindowControlNode}
          {viewControlNode}
        </Row>
      );
    }
    return timeWindowControlNode;
  };

  return (
    <Form onSubmit={actionSubmitFilters} className="gap-0">
      <Stack md>
        {/* Top Row: Scope (full-width on mobile, left on desktop), Search (desktop center), Sort (desktop right) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex items-center lg:flex-1 min-w-0">
            <SegmentedControl<ScopeFilter>
              {...scopeField}
              onChange={actionSelectScope}
              aria-label="Activity scope filter"
              options={scopeOptions}
              size={SegmentedControlSize.SM}
              fullWidth={isMobile}
              wrapperClassName={cn(isMobile && 'w-full')}
              className="max-w-full overflow-x-auto scrollbar-hidden"
            />
          </div>

          {isDesktop && searchInputNode}
          {isDesktop && <div className="flex items-center lg:flex-1 lg:justify-end">{sortControlNode}</div>}
        </div>

        {/* Category Pills: directly under Scope (swipe rail on mobile, wrapped on sm+) */}
        <CategoryFilterRail {...form.getField('categories')} options={categoryOptions} isWrappedLayout={!isMobile} />

        {/* Mobile & Tablet Search: below Categories so Scope + Categories stay grouped */}
        {!isDesktop && searchInputNode}

        <Divider />

        {/* Feed Scope Heading, Archive Toggle & View/Sort Row */}
        <Stack sm>
          <Row wrap between sm>
            <Row wrap sm className="min-w-0">
              <h2 className="text-subheading font-bold text-content-primary sm:text-heading">
                {getFeedScopeHeading(activeScope, selectedCity?.city ?? 'Your City')}
              </h2>
              <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
                {activitiesCount} ideas
              </Badge>

              {activeUnpinned && !isMapView && (
                <Badge
                  variant={BadgeVariant.ACCENT}
                  size={BadgeSize.SM}
                  onRemove={actionClearUnpinned}
                  removeLabel="Clear unpinned filter"
                  title="Showing only plans without map coordinates"
                >
                  Unpinned only
                </Badge>
              )}

              {!isMobile && (
                <Badge
                  variant={BadgeVariant.MUTED}
                  size={BadgeSize.SM}
                  leftIcon={<Icon icon={Clock} size={IconSize.XS} tone={IconTone.WARNING} />}
                  title="Tonight plans stay live until 6:00 AM the next morning, then automatically archive"
                >
                  Cutoff 6:00 AM
                </Badge>
              )}

              {!isMobile && pastToggleNode}
            </Row>

            {renderRightControls()}
          </Row>

          {/* Compact bottom utility row on mobile & tablet: Time (mobile) + Sort (left) + Cards/Map (right) */}
          {!isDesktop && (
            <Stack sm>
              {isMobile && timeWindowControlNode}
              <Row between sm>
                {sortControlNode}
                {viewControlNode}
              </Row>
            </Stack>
          )}
        </Stack>
      </Stack>
    </Form>
  );
}
