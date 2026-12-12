import { useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '#shared/hooks/useDebouncedValue';
import {
  CityOption,
  Coordinates,
  PlaceSearchResponse,
  PlaceSearchResult,
  PlaceSource,
  ReverseGeocodeResponse,
} from '#shared/types';
import type { ApiResult } from '#shared/services/apiClient';
import { resolveLoadError } from '#shared/utils/queryError';
import { placesApi } from '../services/placesApi';

const CITY_AUTOCOMPLETE_CANCEL_GROUP = 'places:city-autocomplete';
const VENUE_SEARCH_CANCEL_GROUP = 'places:venue-search';

export interface UseCityAutocompleteParams {
  query: string;
  enabled: boolean;
  debounceMs?: number;
}

/**
 * Private TanStack Query hook for debounced, race-safe city autocomplete.
 */
export function useCityAutocomplete({ query, enabled, debounceMs = 180 }: UseCityAutocompleteParams) {
  const trimmed = query.trim();
  const debouncedQuery = useDebouncedValue(trimmed, debounceMs);
  const shouldFetch = enabled;

  const autocompleteQuery = useQuery<CityOption[]>({
    queryKey: ['places', 'cities', debouncedQuery.toLowerCase()],
    enabled: shouldFetch,
    staleTime: debouncedQuery.length === 0 ? 5 * 60_000 : 60_000,
    retry: false,
    queryFn: async () => {
      const res = await placesApi.autocompleteCities(debouncedQuery, CITY_AUTOCOMPLETE_CANCEL_GROUP);
      if (!res.ok) {
        if (res.error.isAborted) {
          return [];
        }
        throw res.error;
      }
      return res.data;
    },
  });

  const isDebouncing = enabled && trimmed.length > 0 && trimmed !== debouncedQuery;
  const error = !isDebouncing
    ? resolveLoadError(autocompleteQuery, 'Could not search cities right now.', shouldFetch)
    : undefined;

  const results = autocompleteQuery.data ?? [];

  const { refetch: runRefetch } = autocompleteQuery;
  const refetch = useCallback(() => {
    if (shouldFetch) {
      void runRefetch();
    }
  }, [runRefetch, shouldFetch]);

  return {
    results,
    isLoading: isDebouncing || (shouldFetch && autocompleteQuery.isFetching),
    error,
    refetch,
  };
}

export interface UseVenueSearchParams {
  query: string;
  city: string;
  center?: Coordinates;
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * Private TanStack Query hook for debounced, race-safe venue search.
 */
export function useVenueSearch({ query, city, center, enabled = true, debounceMs = 280 }: UseVenueSearchParams): {
  results: PlaceSearchResult[];
  source: PlaceSource | undefined;
  isLoading: boolean;
  error: string | undefined;
  refetch: () => void;
} {
  const trimmed = query.trim();
  const debouncedQuery = useDebouncedValue(trimmed, debounceMs);
  const shouldFetch = enabled && debouncedQuery.length >= 2;

  const searchQuery = useQuery<PlaceSearchResponse>({
    queryKey: [
      'places',
      'venues',
      city.toLowerCase(),
      debouncedQuery.toLowerCase(),
      center ? Math.round(center.lat * 100) : undefined,
      center ? Math.round(center.lng * 100) : undefined,
    ],
    enabled: shouldFetch,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await placesApi.searchPlaces(debouncedQuery, city, center, VENUE_SEARCH_CANCEL_GROUP);
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const isDebouncing = enabled && trimmed.length >= 2 && trimmed !== debouncedQuery;
  const error =
    enabled && trimmed.length >= 2 && !isDebouncing
      ? resolveLoadError(searchQuery, 'Could not load live venue search.', shouldFetch)
      : undefined;

  const { refetch: runRefetch } = searchQuery;
  const refetch = useCallback(() => {
    if (shouldFetch) {
      void runRefetch();
    }
  }, [runRefetch, shouldFetch]);

  return {
    results: !enabled || trimmed.length < 2 ? [] : (searchQuery.data?.results ?? []),
    source:
      !enabled || trimmed.length < 2
        ? undefined
        : (searchQuery.data?.source ?? (searchQuery.data ? PlaceSource.GOOGLE : undefined)),
    isLoading: isDebouncing || (shouldFetch && searchQuery.isFetching),
    error,
    refetch,
  };
}

/**
 * Private TanStack Query mutation hook for reverse-geocoding dropped map pins.
 */
export function useReverseGeocode() {
  const { mutateAsync, isPending } = useMutation<ApiResult<ReverseGeocodeResponse>, Error, Coordinates>({
    mutationFn: ({ lat, lng }) => placesApi.reverseGeocode(lat, lng),
  });

  return {
    reverseGeocode: mutateAsync,
    isReverseGeocoding: isPending,
  };
}
