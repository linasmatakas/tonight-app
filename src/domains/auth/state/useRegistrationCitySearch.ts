import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '#shared/hooks/useDebouncedValue';
import type { CityOption } from '#shared/types';
import { resolveLoadError } from '#shared/utils/queryError';
import { authApi } from '../services/authApi';

const REGISTER_CITY_CANCEL_GROUP = 'auth:register-city-autocomplete';

/**
 * Private TanStack Query hook powering the verified home-city autocomplete
 * in `RegisterForm` with debounced city search and verified coordinate filtering.
 */
export function useRegistrationCitySearch(query: string, isDropdownOpen: boolean) {
  const trimmed = query.trim();
  const debouncedQuery = useDebouncedValue(trimmed, 240);

  const autocompleteQuery = useQuery<CityOption[]>({
    queryKey: ['places', 'cities', debouncedQuery.toLowerCase()],
    enabled: isDropdownOpen,
    staleTime: debouncedQuery.length === 0 ? 5 * 60_000 : 60_000,
    retry: false,
    queryFn: async () => {
      const res = await authApi.autocompleteCities(debouncedQuery, REGISTER_CITY_CANCEL_GROUP);
      if (!res.ok) {
        if (res.error.isAborted) {
          return [];
        }
        throw res.error;
      }
      const list = Array.isArray(res.data.results) ? res.data.results : [];
      return list.filter((item) => item.lat !== undefined && item.lng !== undefined);
    },
  });

  const isDebouncing = isDropdownOpen && trimmed.length > 0 && trimmed !== debouncedQuery;
  const searchError = !isDebouncing
    ? resolveLoadError(autocompleteQuery, 'Could not search cities right now.', isDropdownOpen)
    : undefined;

  const { refetch: runRefetchOptions } = autocompleteQuery;
  const refetchOptions = useCallback(() => {
    if (isDropdownOpen) {
      void runRefetchOptions();
    }
  }, [isDropdownOpen, runRefetchOptions]);

  return {
    options: autocompleteQuery.data ?? [],
    isLoadingOptions: isDebouncing || (isDropdownOpen && autocompleteQuery.isFetching),
    searchError,
    refetchOptions,
  };
}
