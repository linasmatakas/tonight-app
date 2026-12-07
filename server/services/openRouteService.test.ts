import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoutingSource } from '#shared/types';
import { clearOpenRouteServiceCache, fetchWalkIsochrone, fetchWalkingRoute } from './openRouteService';

describe('openRouteService', () => {
  beforeEach(() => {
    clearOpenRouteServiceCache();
  });

  it('returns fallback when API key is missing', async () => {
    const fetchMock = vi.fn();
    const route = await fetchWalkingRoute(
      [
        { lat: 54.68, lng: 25.28 },
        { lat: 54.69, lng: 25.29 },
      ],
      { apiKey: '', fetchImpl: fetchMock as unknown as typeof fetch },
    );
    const iso = await fetchWalkIsochrone(54.68, 25.28, 15, {
      apiKey: '',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(route).toEqual({ source: RoutingSource.FALLBACK, path: [], legs: [] });
    expect(iso).toEqual({ source: RoutingSource.FALLBACK, minutes: 15 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('parses walking route GeoJSON into [lat, lng] coordinates, legs, midpoints, and caches results', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            geometry: {
              type: 'LineString',
              coordinates: [
                [25.28, 54.68],
                [25.285, 54.685],
                [25.29, 54.69],
              ],
            },
            properties: {
              segments: [{ distance: 920.4, duration: 660 }],
              way_points: [0, 2],
            },
          },
        ],
      }),
    });

    const stops = [
      { lat: 54.68, lng: 25.28 },
      { lat: 54.69, lng: 25.29 },
    ];
    const first = await fetchWalkingRoute(stops, {
      apiKey: 'test-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const second = await fetchWalkingRoute(stops, {
      apiKey: 'test-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(first.source).toBe(RoutingSource.OPENROUTESERVICE);
    expect(first.path).toEqual([
      [54.68, 25.28],
      [54.685, 25.285],
      [54.69, 25.29],
    ]);
    expect(first.legs).toEqual([
      {
        distanceMeters: 920.4,
        durationSeconds: 660,
        midpoint: [54.685, 25.285],
      },
    ]);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('parses 15-minute walking isochrone polygon into [lat, lng] and caches results', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [25.27, 54.67],
                  [25.29, 54.67],
                  [25.29, 54.69],
                  [25.27, 54.67],
                ],
              ],
            },
          },
        ],
      }),
    });

    const first = await fetchWalkIsochrone(54.68, 25.28, 15, {
      apiKey: 'test-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const second = await fetchWalkIsochrone(54.68, 25.28, 15, {
      apiKey: 'test-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(first.source).toBe(RoutingSource.OPENROUTESERVICE);
    expect(first.minutes).toBe(15);
    expect(first.polygon).toEqual([
      [54.67, 25.27],
      [54.67, 25.29],
      [54.69, 25.29],
      [54.67, 25.27],
    ]);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falls back gracefully on upstream HTTP errors or network failures', async () => {
    const errorFetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const rejectedFetch = vi.fn().mockRejectedValue(new Error('Network down'));

    const route = await fetchWalkingRoute(
      [
        { lat: 54.68, lng: 25.28 },
        { lat: 54.69, lng: 25.29 },
      ],
      { apiKey: 'test-key', fetchImpl: errorFetch as unknown as typeof fetch },
    );
    const iso = await fetchWalkIsochrone(54.68, 25.28, 15, {
      apiKey: 'test-key',
      fetchImpl: rejectedFetch as unknown as typeof fetch,
    });

    expect(route.source).toBe(RoutingSource.FALLBACK);
    expect(iso.source).toBe(RoutingSource.FALLBACK);
  });
});
