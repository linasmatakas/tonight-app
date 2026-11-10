import React, { useState } from 'react';
import { Globe, Building2, TrendingUp, Sparkles, Home, Search, X, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { useModal, useFilters } from '#shared/hooks';
import { getCategoriesForScope, toCategoryOption } from '#shared/data/categories';
import {
  ScopeFilter,
  FeedSortOrder,
  ModalType,
  ALL_FILTER,
  CategoryFilter,
  ButtonVariant,
  ButtonSize,
  SelectableItemVariant,
  SegmentedControlSize,
} from '#shared/types';
import {
  InputField,
  SegmentedControl,
  SelectableGroup,
  IconButton,
  Button,
} from '#shared/ui';

export function ScopeFilterBar() {
  const { openModal } = useModal();
  const {
    scope,
    setScope,
    selectedCity,
    selectedCategory,
    setSelectedCategory,
    sortOrder,
    setSortOrder,
    searchQuery,
    setSearchQuery,
  } = useFilters();

  const [showAllCategories, setShowAllCategories] = useState(false);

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
    setScope(newScope);
    const validInNewScope = getCategoriesForScope(newScope).some((c) => c.id === selectedCategory);
    if (!validInNewScope && selectedCategory !== ALL_FILTER) {
      setSelectedCategory(ALL_FILTER);
    }
  };

  const actionSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const actionClearSearch = () => {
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
      icon: <Home className="h-3.5 w-3.5" />,
      desc: 'Staying in & cozy vibes',
    },
    {
      id: ScopeFilter.CITY,
      label: selectedCity.city,
      icon: <Building2 className="h-3.5 w-3.5" />,
      desc: selectedCity.displayName,
    },
    {
      id: ScopeFilter.WORLDWIDE,
      label: 'Worldwide',
      icon: <Globe className="h-3.5 w-3.5" />,
      desc: 'Global feeds',
    },
  ];

  return (
    <div className="space-y-3">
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
          className="overflow-x-auto scrollbar-none"
        />

        {/* Search Bar + Sort Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Dashboard Keyword Search */}
          <div className="flex-1 sm:w-56 md:w-64">
            <InputField
              type="text"
              value={searchQuery}
              onChange={actionSearchChange}
              placeholder="Search plans, venues, vibes..."
              className="!py-1.5"
              leftElement={<Search className="h-3.5 w-3.5 text-zinc-500" />}
              rightElement={
                searchQuery ? (
                  <IconButton
                    icon={<X className="h-3.5 w-3.5" />}
                    aria-label="Clear search"
                    size={ButtonSize.XS}
                    variant={ButtonVariant.GHOST}
                    onClick={actionClearSearch}
                    className="text-zinc-500 hover:text-zinc-300"
                  />
                ) : undefined
              }
            />
          </div>

          {scope === ScopeFilter.CITY && (
            <Button
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              onClick={actionOpenCitySelector}
              className="!text-xs !text-violet-400 hover:!text-violet-300 underline underline-offset-4 whitespace-nowrap !p-0 !h-auto !bg-transparent"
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
                icon: <TrendingUp className="h-3 w-3 text-amber-400" />,
              },
              {
                value: FeedSortOrder.NEWEST,
                label: 'Newest',
                icon: <Sparkles className="h-3 w-3 text-violet-400" />,
              },
              {
                value: FeedSortOrder.TIME_SLOT,
                label: 'Time',
                icon: <Clock className="h-3 w-3 text-cyan-400" />,
              },
            ]}
            value={sortOrder}
            onChange={actionSortChange}
            size={SegmentedControlSize.XS}
          />
        </div>
      </div>

      {/* Category Pills Scroller / Wrap with More button */}
      <div
        className={`flex items-center gap-1.5 pb-1 pt-0.5 ${
          showAllCategories ? 'flex-wrap' : 'overflow-x-auto scrollbar-none'
        }`}
      >
        <SelectableGroup
          variant={SelectableItemVariant.CHIP}
          options={[
            {
              value: ALL_FILTER,
              icon: '✨',
              label: 'All Ideas',
              accentColor: 'border-violet-500/30 bg-violet-500/15 text-violet-300 font-semibold',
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
            variant={isExpanded ? ButtonVariant.SECONDARY : ButtonVariant.OUTLINE}
            size={ButtonSize.XS}
            onClick={actionToggleShowAllCategories}
            rightIcon={isExpanded ? <ChevronUp className="h-3 w-3 text-zinc-400" /> : <ChevronDown className="h-3 w-3 text-zinc-400" />}
            title={isExpanded ? 'Show fewer categories' : 'Show all categories'}
            className={`shrink-0 !rounded-full !px-3 !py-1.5 ${
              isExpanded
                ? '!border-zinc-800 !bg-zinc-900/80 !text-zinc-400 hover:!border-zinc-700 hover:!text-zinc-200'
                : '!border-dashed !border-zinc-700 hover:!border-zinc-500 !bg-zinc-900/80 !text-zinc-300 hover:!text-white'
            }`}
          >
            {isExpanded ? (
              <span>Less</span>
            ) : (
              <>
                <span>More</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-normal">
                  +{currentCategories.length - INITIAL_VISIBLE_COUNT}
                </span>
              </>
            )}
          </Button>
        )}
      </div>

      {/* Clean Divider */}
      <div className="border-b border-zinc-800/80 pt-1" />
    </div>
  );
};
