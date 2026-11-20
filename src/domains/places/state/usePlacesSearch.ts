import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  CityOption,
  Coordinates,
  PlaceSearchResponse,
  PlaceSearchResult,
  PlaceSource,
  ReverseGeocodeResponse,
} from '#shared/types';
import type { ApiResult } from '#shared/services/apiClient';
import { POPULAR_CITIES } from '#shared/data/categories';
import { placesApi } from '../services/placesApi';

const CITY_AUTOCOMPLETE_CANCEL_GROUP = 'places:city-autocomplete';
const VENUE_SEARCH_CANCEL_GROUP = 'places:venue-search';

function useDebouncedValue(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (delayMs <= 0) {
      return;
    }
    if (!value) {
      setDebounced('');
      return;
    }
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return delayMs <= 0 ? value : debounced;
}

export interface UseCityAutocompleteParams {
  query: string;
  enabled: boolean;
  debounceMs?: number;
}

/**
 * Private TanStack Query hook for debounced, race-safe city autocomplete.
 */
export function useCityAutocomplete({
  query,
  enabled,
  debounceMs = 180,
}: UseCityAutocompleteParams) {
  const trimmed = query.trim();
  const debouncedQuery = useDebouncedValue(trimmed, debounceMs);
  const shouldFetch = enabled && debouncedQuery.length > 0;

  const autocompleteQuery = useQuery<CityOption[]>({
    queryKey: ['places', 'cities', debouncedQuery.toLowerCase()],
    enabled: shouldFetch,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await placesApi.autocompleteCities(
        debouncedQuery,
        CITY_AUTOCOMPLETE_CANCEL_GROUP
      );
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const isDebouncing = enabled && trimmed.length > 0 && trimmed !== debouncedQuery;
  const results =
    trimmed.length === 0
      ? POPULAR_CITIES
      : autocompleteQuery.data && autocompleteQuery.data.length > 0
        ? autocompleteQuery.data
        : POPULAR_CITIES;

  return {
    results,
    isLoading: isDebouncing || (shouldFetch && autocompleteQuery.isFetching),
  };
}

export interface UseVenueSearchParams {
  query: string;
  city: string;
  center: Coordinates;
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * Private TanStack Query hook for debounced, race-safe venue search.
 */
export function useVenueSearch({
  query,
  city,
  center,
  enabled = true,
  debounceMs = 280,
}: UseVenueSearchParams): {
  results: PlaceSearchResult[];
  source: PlaceSource | undefined;
  isLoading: boolean;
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
      Math.round(center.lat * 100),
      Math.round(center.lng * 100),
    ],
    enabled: shouldFetch,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await placesApi.searchPlaces(
        debouncedQuery,
        city,
        center,
        VENUE_SEARCH_CANCEL_GROUP
      );
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  const isDebouncing = enabled && trimmed.length >= 2 && trimmed !== debouncedQuery;

  return {
    results: !enabled || trimmed.length < 2 ? [] : (searchQuery.data?.results ?? []),
    source:
      !enabled || trimmed.length < 2
        ? undefined
        : searchQuery.data?.source ?? (searchQuery.data ? PlaceSource.GOOGLE : undefined),
    isLoading: isDebouncing || (shouldFetch && searchQuery.isFetching),
  };
}

/**
 * Private TanStack Query mutation hook for reverse-geocoding dropped map pins.
 */
export function useReverseGeocode() {
  const { mutateAsync, isPending } = useMutation<
    ApiResult<ReverseGeocodeResponse>,
    Error,
    Coordinates
  >({
    mutationFn: ({ lat, lng }) => placesApi.reverseGeocode(lat, lng),
  });

  return {
    reverseGeocode: mutateAsync,
    isReverseGeocoding: isPending,
  };
}
