import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { ScopeFilter, FeedSortOrder, CityOption, ALL_FILTER, CategoryFilter } from '../types';
import { POPULAR_CITIES } from '../data/categories';
import { storageService, StorageKey } from '../services/storageService';

interface FilterContextType {
  selectedCity: CityOption;
  setSelectedCity: (city: CityOption) => void;
  scope: ScopeFilter;
  setScope: (scope: ScopeFilter) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (cat: CategoryFilter) => void;
  sortOrder: FeedSortOrder;
  setSortOrder: (sort: FeedSortOrder) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  includePast: boolean;
  setIncludePast: (include: boolean) => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export const FilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedCity, setSelectedCityState] = useState<CityOption>(() => {
    const saved = storageService.getItem(StorageKey.SELECTED_CITY);
    if (saved) {
      const matched = POPULAR_CITIES.find((c) => c.city.toLowerCase() === saved.city.toLowerCase());
      if (matched) {return matched;}
      return saved;
    }
    return POPULAR_CITIES[0];
  });

  const setSelectedCity = useCallback((city: CityOption) => {
    setSelectedCityState(city);
    storageService.setItem(StorageKey.SELECTED_CITY, city);
  }, []);


  const [scope, setScopeState] = useState<ScopeFilter>(() => {
    return storageService.getItem(StorageKey.FILTER_SCOPE) || ScopeFilter.CITY;
  });

  const setScope = useCallback((newScope: ScopeFilter) => {
    setScopeState(newScope);
    storageService.setItem(StorageKey.FILTER_SCOPE, newScope);
  }, []);

  const [selectedCategory, setSelectedCategoryState] = useState<CategoryFilter>(() => {
    return storageService.getItem(StorageKey.FILTER_CATEGORY) || ALL_FILTER;
  });

  const setSelectedCategory = useCallback((cat: CategoryFilter) => {
    setSelectedCategoryState(cat);
    storageService.setItem(StorageKey.FILTER_CATEGORY, cat);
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
    <FilterContext.Provider value={value}>
      {children}
    </FilterContext.Provider>
  );
};

export const useFilters = () => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
};
