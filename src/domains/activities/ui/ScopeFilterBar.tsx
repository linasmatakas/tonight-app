import React, { useEffect, useState } from 'react';
import { Globe, Building2, TrendingUp, Sparkles, Home, Search, X, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { useModal } from '#shared/store/ui';
import { useSelectedCity } from '#domains/places';
import { useFeedFilters } from './useFeedFilters';
import { getCategoriesForScope, toCategoryOption } from '#shared/data/categories';
import {
  ScopeFilter,
  FeedSortOrder,
  ModalType,
  ALL_FILTER,
  CategoryFilter,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  SelectableItemVariant,
  SegmentedControlSize,
  IconSize,
  IconTone,
} from '#shared/types';
import {
  InputField,
  SegmentedControl,
  SelectableGroup,
  IconButton,
  Button,
  Badge,
  Divider,
  Stack,
  Row,
  Icon,
} from '#shared/ui';
import { cn } from '#shared/utils/classNames';

export function ScopeFilterBar() {
  const openModal = useModal((s) => s.openModal);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const {
    scope,
    selectedCategory,
    setSelectedCategory,
    sortOrder,
    setSortOrder,
    searchQuery,
    setSearchQuery,
    updateFilters,
  } = useFeedFilters();

  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchInput, setSearchInput] = useState(searchQuery);

  useEffect(() => {
    setSearchInput((prev) => (prev.trim() === searchQuery ? prev : searchQuery));
  }, [searchQuery]);

  const currentCategories = React.useMemo(() => getCategoriesForScope(scope), [scope]);
  const INITIAL_VISIBLE_COUNT = 4;
  const hasMoreCategories = currentCategories.length > INITIAL_VISIBLE_COUNT;

  const isSelectedCategoryHidden = React.useMemo(() => {
    if (selectedCategory === ALL_FILTER) {return false;}
    const selectedIndex = currentCategories.findIndex((c) => c.id === selectedCategory);
    return selectedIndex >= INITIAL_VISIBLE_COUNT;
  }, [selectedCategory, currentCategories, INITIAL_VISIBLE_COUNT]);

  const isExpanded = showAllCategories || isSelectedCategoryHidden;

  const visibleCategories = isExpanded
    ? currentCategories
    : currentCategories.slice(0, INITIAL_VISIBLE_COUNT);

  const actionScopeChange = (newScope: ScopeFilter) => {
    const validInNewScope = getCategoriesForScope(newScope).some((c) => c.id === selectedCategory);
    updateFilters({
      scope: newScope,
      ...(!validInNewScope && selectedCategory !== ALL_FILTER
        ? { selectedCategory: ALL_FILTER }
        : {}),
    });
  };

  const actionSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    setSearchInput(nextValue);
    setSearchQuery(nextValue);
  };

  const actionClearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
  };

  const actionOpenCitySelector = () => {
    openModal(ModalType.CITY_SELECTOR);
  };

  const actionSortChange = (val: FeedSortOrder) => {
    setSortOrder(val);
  };

  const actionSelectCategory = (cat: CategoryFilter) => {
    setSelectedCategory(cat);
  };

  const actionToggleShowAllCategories = () => {
    setShowAllCategories((prev) => !prev);
  };

  const scopes: { id: ScopeFilter; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: ScopeFilter.HOME,
      label: 'At Home',
      icon: <Icon icon={Home} size={IconSize.SM} />,
      desc: 'Staying in & cozy vibes',
    },
    {
      id: ScopeFilter.CITY,
      label: selectedCity.city,
      icon: <Icon icon={Building2} size={IconSize.SM} />,
      desc: selectedCity.displayName,
    },
    {
      id: ScopeFilter.WORLDWIDE,
      label: 'Worldwide',
      icon: <Icon icon={Globe} size={IconSize.SM} />,
      desc: 'Global feeds',
    },
  ];

  return (
    <Stack md>
      {/* Top Scope, Search & Sorting Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        {/* Scope Selector: At Home | City | Worldwide via SegmentedControl */}
        <SegmentedControl
          aria-label="Activity scope filter"
          options={scopes.map((s) => ({
            value: s.id,
            label: s.label,
            icon: s.icon,
          }))}
          value={scope}
          onChange={actionScopeChange}
          size={SegmentedControlSize.SM}
          className="overflow-x-auto scrollbar-hidden"
        />

        {/* Search Bar + Sort Controls */}
        <Row wrap sm>
          {/* Dashboard Keyword Search */}
          <div className="flex-1 sm:w-56 md:w-64">
            <InputField
              type="text"
              value={searchInput}
              onChange={actionSearchChange}
              placeholder="Search plans, venues, vibes..."
              compact
              leftElement={<Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />}
              rightElement={
                searchInput ? (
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

          {scope === ScopeFilter.CITY && (
            <Button
              variant={ButtonVariant.LINK}
              size={ButtonSize.SM}
              onClick={actionOpenCitySelector}
              className="whitespace-nowrap"
            >
              Switch city
            </Button>
          )}

          {/* Sort Controls via SegmentedControl */}
          <SegmentedControl
            aria-label="Sort activities"
            options={[
              {
                value: FeedSortOrder.TRENDING,
                label: 'Trending',
                icon: <Icon icon={TrendingUp} size={IconSize.SM} tone={IconTone.WARNING} />,
              },
              {
                value: FeedSortOrder.NEWEST,
                label: 'Newest',
                icon: <Icon icon={Sparkles} size={IconSize.SM} tone={IconTone.ACCENT} />,
              },
              {
                value: FeedSortOrder.TIME_SLOT,
                label: 'Time',
                icon: <Icon icon={Clock} size={IconSize.SM} tone={IconTone.ACCENT} />,
              },
            ]}
            value={sortOrder}
            onChange={actionSortChange}
            size={SegmentedControlSize.SM}
          />
        </Row>
      </div>

      {/* Category Pills Scroller / Wrap with More button */}
      <div className={cn('pb-1 pt-0.5', !showAllCategories && 'overflow-x-auto scrollbar-hidden')}>
        <Row wrap={showAllCategories} sm>
          <SelectableGroup
            variant={SelectableItemVariant.CHIP}
            options={[
              {
                value: ALL_FILTER,
                icon: '✨',
                label: 'All Ideas',
                accentColor: 'border-accent-line bg-accent-surface text-accent-content font-semibold',
              },
              ...visibleCategories.map(toCategoryOption),
            ]}
            value={selectedCategory}
            onChange={actionSelectCategory}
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
                isExpanded
                  ? <Icon icon={ChevronUp} size={IconSize.XS} tone={IconTone.MUTED} />
                  : <Icon icon={ChevronDown} size={IconSize.XS} tone={IconTone.MUTED} />
              }
              title={isExpanded ? 'Show fewer categories' : 'Show all categories'}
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
                    +{currentCategories.length - INITIAL_VISIBLE_COUNT}
                  </Badge>
                </>
              )}
            </Button>
          )}
        </Row>
      </div>

      {/* Clean Divider */}
      <Divider />
    </Stack>
  );
}
