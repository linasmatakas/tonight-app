import { create } from 'zustand';
import {
  ALL_FILTER,
  CategoryFilter,
  FeedSortOrder,
  ScopeFilter,
  StorageKey,
} from '#shared/types';
import { getStorageItem, setStorageItem } from '#shared/services/storageService';

export interface ActivityFeedFiltersState {
  scope: ScopeFilter;
  setScope: (scope: ScopeFilter) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (category: CategoryFilter) => void;
  sortOrder: FeedSortOrder;
  setSortOrder: (sortOrder: FeedSortOrder) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  includePast: boolean;
  setIncludePast: (includePast: boolean) => void;
}

/**
 * Public store owning the Tonight activities feed filter state.
 */
export const useActivityFeedFilters = create<ActivityFeedFiltersState>(
  (set) => ({
    scope: getStorageItem(StorageKey.FILTER_SCOPE) || ScopeFilter.CITY,
    setScope: (scope: ScopeFilter) => {
      setStorageItem(StorageKey.FILTER_SCOPE, scope);
      set({ scope });
    },
    selectedCategory:
      getStorageItem(StorageKey.FILTER_CATEGORY) || ALL_FILTER,
    setSelectedCategory: (selectedCategory: CategoryFilter) => {
      setStorageItem(StorageKey.FILTER_CATEGORY, selectedCategory);
      set({ selectedCategory });
    },
    sortOrder: FeedSortOrder.TRENDING,
    setSortOrder: (sortOrder: FeedSortOrder) => set({ sortOrder }),
    searchQuery: '',
    setSearchQuery: (searchQuery: string) => set({ searchQuery }),
    includePast: false,
    setIncludePast: (includePast: boolean) => set({ includePast }),
  })
);
