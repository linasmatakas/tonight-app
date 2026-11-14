import React, { useState, useCallback, useMemo } from 'react';
import { ScopeFilter, FeedSortOrder, CityOption, ALL_FILTER, CategoryFilter, StorageKey } from '#shared/types';
import { POPULAR_CITIES } from '#shared/data/categories';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';
import { FiltersContext } from './filtersContextDef';

export function FiltersProvider({ children }: { children: React.ReactNode }) {
  const [selectedCity, setSelectedCityState] = useState<CityOption>(() => {
    const saved = getStorageItem(StorageKey.SELECTED_CITY);
    if (saved) {
      const matched = POPULAR_CITIES.find((c) => c.city.toLowerCase() === saved.city.toLowerCase());
      if (matched) {return matched;}
      return saved;
    }
    return POPULAR_CITIES[0];
  });

  const setSelectedCity = useCallback((city: CityOption) => {
    setSelectedCityState(city);
    setStorageItem(StorageKey.SELECTED_CITY, city);
  }, []);


  const [scope, setScopeState] = useState<ScopeFilter>(() => {
    return getStorageItem(StorageKey.FILTER_SCOPE) || ScopeFilter.CITY;
  });

  const setScope = useCallback((newScope: ScopeFilter) => {
    setScopeState(newScope);
    setStorageItem(StorageKey.FILTER_SCOPE, newScope);
  }, []);

  const [selectedCategory, setSelectedCategoryState] = useState<CategoryFilter>(() => {
    return getStorageItem(StorageKey.FILTER_CATEGORY) || ALL_FILTER;
  });

  const setSelectedCategory = useCallback((cat: CategoryFilter) => {
    setSelectedCategoryState(cat);
    setStorageItem(StorageKey.FILTER_CATEGORY, cat);
  }, []);
  const [sortOrder, setSortOrder] = useState<FeedSortOrder>(FeedSortOrder.TRENDING);
  const [searchQuery, setSearchQuery] = useState('');
  const [includePast, setIncludePast] = useState(false);

  const value = useMemo(
    () => ({
      selectedCity,
      setSelectedCity,
      scope,
      setScope,
      selectedCategory,
      setSelectedCategory,
      sortOrder,
      setSortOrder,
      searchQuery,
      setSearchQuery,
      includePast,
      setIncludePast,
    }),
    [
      selectedCity,
      setSelectedCity,
      scope,
      setScope,
      selectedCategory,
      setSelectedCategory,
      sortOrder,
      setSortOrder,
      searchQuery,
      setSearchQuery,
      includePast,
      setIncludePast,
    ]
  );

  return (
    <FiltersContext.Provider value={value}>
      {children}
    </FiltersContext.Provider>
  );
};

