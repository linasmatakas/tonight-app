import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Clock,
  History,
  Search,
  X,
} from 'lucide-react';
import { useDebouncedValue } from '#shared/hooks/useDebouncedValue';
import { useAppForm, useFormSync } from '#shared/hooks/ui';
import {
  feedFilterFormSchema,
  type FeedFilterFormValues,
} from '#shared/schemas/routes';
import { useModal } from '#shared/store/ui';
import { useSelectedCity } from '#domains/places';
import {
  ALL_CATEGORY_FILTER_OPTION,
  getCategoriesForScope,
  toCategoryOption,
} from '#shared/data/categories';
import {
  ALL_FILTER,
  BadgeSize,
  BadgeVariant,
  ButtonSize,
  ButtonVariant,
  type CategoryFilter,
  FeedSortOrder,
  FeedViewMode,
  IconSize,
  IconTone,
  ModalType,
  ScopeFilter,
  SegmentedControlRole,
  SegmentedControlSize,
  SelectableItemRole,
  SelectableItemVariant,
} from '#shared/types';
import {
  Badge,
  Button,
  Divider,
  Form,
  Icon,
  IconButton,
  InputField,
  Row,
  SegmentedControl,
  SelectableGroup,
  SelectableItem,
  Stack,
} from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import {
  buildFeedScopeOptions,
  FEED_SORT_OPTIONS,
  FEED_VIEW_OPTIONS,
  getFeedScopeHeading,
} from './scopeOptions';
import { useFeedFilters } from './useFeedFilters';

const INITIAL_VISIBLE_CATEGORY_COUNT = 4;
const SEARCH_DEBOUNCE_MS = 250;

function isTrimmedQueryEqual(liveValue: string, externalValue: string): boolean {
  return liveValue.trim() === externalValue;
}

export interface ScopeFilterBarProps {
  activitiesCount: number;
}

export function ScopeFilterBar({ activitiesCount }: ScopeFilterBarProps) {
  const openModal = useModal((s) => s.openModal);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { filters, updateFilters } = useFeedFilters();

  const [showAllCategories, setShowAllCategories] = useState(false);

  const handleValuesChange = (
    changed: Partial<FeedFilterFormValues>,
    allValues: FeedFilterFormValues
  ) => {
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
    isEqual: { q: isTrimmedQueryEqual },
  });

  const activeScope = form.useFieldValue('scope');
  const activeCategory = form.useFieldValue('category');
  const activeSearch = form.useFieldValue('q');
  const activePast = form.useFieldValue('past');
  const debouncedSearch = useDebouncedValue(activeSearch, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (
      debouncedSearch === activeSearch &&
      debouncedSearch.trim() !== filters.q
    ) {
      updateFilters({ q: debouncedSearch });
    }
  }, [activeSearch, debouncedSearch, filters.q, updateFilters]);

  const currentCategories = useMemo(
    () => getCategoriesForScope(activeScope),
    [activeScope]
  );
  const hasMoreCategories =
    currentCategories.length > INITIAL_VISIBLE_CATEGORY_COUNT;

  const isSelectedCategoryHidden = useMemo(() => {
    if (activeCategory === ALL_FILTER) {
      return false;
    }
    const selectedIndex = currentCategories.findIndex(
      (c) => c.id === activeCategory
    );
    return selectedIndex >= INITIAL_VISIBLE_CATEGORY_COUNT;
  }, [activeCategory, currentCategories]);

  const isExpanded = showAllCategories || isSelectedCategoryHidden;

  const visibleCategories = useMemo(
    () =>
      isExpanded
        ? currentCategories
        : currentCategories.slice(0, INITIAL_VISIBLE_CATEGORY_COUNT),
    [currentCategories, isExpanded]
  );

  const scopeOptions = useMemo(
    () => buildFeedScopeOptions(selectedCity.city),
    [selectedCity.city]
  );

  const categoryOptions = useMemo(
    () => [ALL_CATEGORY_FILTER_OPTION, ...visibleCategories.map(toCategoryOption)],
    [visibleCategories]
  );

  const actionScopeChange = (newScope: ScopeFilter) => {
    const currentCategory = form.getValue('category');
    const validInNewScope = getCategoriesForScope(newScope).some(
      (c) => c.id === currentCategory
    );
    if (!validInNewScope && currentCategory !== ALL_FILTER) {
      form.resetDependentFields({ category: ALL_FILTER });
    }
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

  const actionOpenCitySelector = () => {
    openModal(ModalType.CITY_SELECTOR);
  };

  const actionToggleShowAllCategories = () => {
    setShowAllCategories((prev) => !prev);
  };

  const pastField = form.getField('past');
  const actionTogglePast = () => {
    pastField.onChange(!activePast);
  };

  return (
    <Form onSubmit={actionSubmitFilters} className="gap-0">
      <Stack md>
        {/* Top Row: Scope (left), Search (centered), Sorting (right) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-2 lg:flex-1 min-w-0">
            <SegmentedControl<ScopeFilter>
              {...form.getField('scope', { onCustomChange: actionScopeChange })}
              aria-label="Activity scope filter"
              options={scopeOptions}
              size={SegmentedControlSize.SM}
              className="overflow-x-auto scrollbar-hidden"
            />

            {activeScope === ScopeFilter.CITY && (
              <Button
                variant={ButtonVariant.LINK}
                size={ButtonSize.SM}
                onClick={actionOpenCitySelector}
                className="whitespace-nowrap"
              >
                Switch city
              </Button>
            )}
          </div>

          <div className="w-full lg:w-64 xl:w-72 lg:shrink-0">
            <InputField
              {...form.getField('q')}
              type="text"
              aria-label="Search plans, venues, vibes"
              placeholder="Search plans, venues, vibes..."
              compact
              leftElement={
                <Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />
              }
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

          <div className="flex items-center lg:flex-1 lg:justify-end">
            <SegmentedControl<FeedSortOrder>
              {...form.getField('sort')}
              aria-label="Sort activities"
              options={FEED_SORT_OPTIONS}
              size={SegmentedControlSize.SM}
            />
          </div>
        </div>

        {/* Category Pills Scroller / Wrap with More button */}
        <div
          className={cn(
            'pb-1 pt-0.5',
            !showAllCategories && 'overflow-x-auto scrollbar-hidden'
          )}
        >
          <Row wrap={showAllCategories} sm>
            <SelectableGroup<CategoryFilter>
              {...form.getField('category')}
              variant={SelectableItemVariant.CHIP}
              options={categoryOptions}
              wrapperClassName="contents"
              gridClassName="contents"
            />

            {hasMoreCategories && (
              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                pill
                onClick={actionToggleShowAllCategories}
                rightIcon={
                  <Icon
                    icon={ChevronDown}
                    size={IconSize.XS}
                    tone={IconTone.MUTED}
                    className={cn(
                      'transition-transform duration-200',
                      isExpanded && 'rotate-180'
                    )}
                  />
                }
                title={
                  isExpanded ? 'Show fewer categories' : 'Show all categories'
                }
                className={cn(
                  'shrink-0',
                  !isExpanded && 'border-dashed bg-transparent'
                )}
              >
                {isExpanded ? (
                  <span>Less</span>
                ) : (
                  <>
                    <span>More</span>
                    <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
                      +{currentCategories.length - INITIAL_VISIBLE_CATEGORY_COUNT}
                    </Badge>
                  </>
                )}
              </Button>
            )}
          </Row>
        </div>

        {/* Clean Divider */}
        <Divider />

        {/* Feed Scope Heading, Archive Toggle & View Switcher */}
        <Row wrap between md>
          <Row wrap sm>
            <h2 className="text-subheading font-bold text-content-primary sm:text-heading">
              {getFeedScopeHeading(activeScope, selectedCity.city)}
            </h2>
            <Badge variant={BadgeVariant.DEFAULT} size={BadgeSize.XS}>
              {activitiesCount} ideas
            </Badge>

            <Row sm>
              <Badge
                variant={BadgeVariant.MUTED}
                size={BadgeSize.SM}
                leftIcon={
                  <Icon icon={Clock} size={IconSize.XS} tone={IconTone.ACCENT} />
                }
                title="Tonight plans stay live until 6:00 AM the next morning, then automatically archive"
              >
                Cutoff 6:00 AM
              </Badge>

              <SelectableItem
                role={SelectableItemRole.CHECKBOX}
                variant={SelectableItemVariant.CHIP}
                isSelected={activePast}
                onClick={actionTogglePast}
                icon={<Icon icon={History} size={IconSize.XS} />}
                label={activePast ? 'Showing Past' : 'Include past night'}
                title={
                  activePast ? 'Hide past archived plans' : 'Show past plans'
                }
                className="rounded-full py-0.5 text-micro"
                accentColor="bg-warning-surface border-warning-line text-warning-content hover:border-warning-fill"
              />
            </Row>
          </Row>

          <SegmentedControl<FeedViewMode>
            {...form.getField('view')}
            size={SegmentedControlSize.SM}
            role={SegmentedControlRole.TABLIST}
            aria-label="Feed display view"
            options={FEED_VIEW_OPTIONS}
          />
        </Row>
      </Stack>
    </Form>
  );
}
