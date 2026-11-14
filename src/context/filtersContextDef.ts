import { createContext } from 'react';
import { ScopeFilter, FeedSortOrder, CityOption, CategoryFilter } from '#shared/types';

export interface FiltersContextType {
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

export const FiltersContext = createContext<FiltersContextType | undefined>(undefined);
