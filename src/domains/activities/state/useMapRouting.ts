import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { placesContracts } from '#shared/schemas/places';
import { api } from '#shared/services/apiClient';
import { Coordinates, WalkIsochroneResponse, WalkingRouteResponse } from '#shared/types';
import { haversineDistanceMeters } from '#shared/utils/geo';

const ROUTING_STALE_TIME_MS = 30 * 60 * 1000;
const ROUTING_GC_TIME_MS = 60 * 60 * 1000;
const MAX_WALKABLE_LEG_METERS = 25_000;

function roundKey(value: number): string {
  return value.toFixed(4);
}

function areStopsWithinWalkingRange(stops: readonly Coordinates[]): boolean {
  for (let i = 1; i < stops.length; i += 1) {
    if (haversineDistanceMeters(stops[i - 1], stops[i]) > MAX_WALKABLE_LEG_METERS) {
      return false;
    }
  }
  return true;
}

/**
 * Fetches a pedestrian street route connecting 2..5 stops via the server OpenRouteService proxy.
 * Skips remote routing when any leg exceeds `MAX_WALKABLE_LEG_METERS` (25 km).
 */
export function useWalkingRoute(
  stops: readonly Coordinates[],
  enabled: boolean,
): { data: WalkingRouteResponse | undefined; isFetching: boolean } {
  const canQuery = enabled && stops.length >= 2 && stops.length <= 5 && areStopsWithinWalkingRange(stops);
  const stopsKey = useMemo(
    () => (canQuery ? stops.map((s) => `${roundKey(s.lat)},${roundKey(s.lng)}`).join('|') : ''),
    [canQuery, stops],
  );

  const query = useQuery<WalkingRouteResponse>({
    queryKey: ['places', 'walking-route', stopsKey],
    enabled: canQuery,
    staleTime: ROUTING_STALE_TIME_MS,
    gcTime: ROUTING_GC_TIME_MS,
    retry: false,
    queryFn: async () => {
      const res = await api.call(placesContracts.walkingRoute, {
        body: { stops: stops.map(({ lat, lng }) => ({ lat, lng })) },
      });
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  return {
    data: canQuery ? query.data : undefined,
    isFetching: canQuery && query.isFetching,
  };
}

/**
 * Fetches a 15-minute pedestrian walking isochrone polygon around a coordinate
 * via the server OpenRouteService proxy.
 */
export function useWalkIsochrone(
  center: Coordinates | undefined,
  enabled: boolean,
  minutes = 15,
): { data: WalkIsochroneResponse | undefined; isFetching: boolean } {
  const canQuery = enabled && center !== undefined;
  const centerKey = canQuery ? `${roundKey(center.lat)},${roundKey(center.lng)}:${minutes}` : '';

  const query = useQuery<WalkIsochroneResponse>({
    queryKey: ['places', 'walk-isochrone', centerKey],
    enabled: canQuery,
    staleTime: ROUTING_STALE_TIME_MS,
    gcTime: ROUTING_GC_TIME_MS,
    retry: false,
    queryFn: async () => {
      if (!center) {
        throw new Error('Missing center coordinates');
      }
      const res = await api.call(placesContracts.walkIsochrone, {
        query: { lat: center.lat, lng: center.lng, minutes },
      });
      if (!res.ok) {
        throw res.error;
      }
      return res.data;
    },
  });

  return {
    data: canQuery ? query.data : undefined,
    isFetching: canQuery && query.isFetching,
  };
}
