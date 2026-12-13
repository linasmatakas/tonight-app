import { describe, expect, it } from 'vitest';
import { LocationKind } from '#shared/types';
import { PINNED_SPOT_LABEL, resolveActivityLocationDisplay } from '#shared/utils/activity';

describe('resolveActivityLocationDisplay', () => {
  it('returns pinned venue display when verified venue coordinates and name are present', () => {
    expect(
      resolveActivityLocationDisplay({
        venueOrPlace: 'Blue Bottle Coffee',
        lat: 30.2672,
        lng: -97.7431,
        locationKind: LocationKind.VENUE,
      }),
    ).toEqual({
      hasCoords: true,
      kind: LocationKind.VENUE,
      label: 'Blue Bottle Coffee',
    });
  });

  it('returns static Pinned spot fallback when custom pin has coordinates but empty text', () => {
    expect(
      resolveActivityLocationDisplay({
        venueOrPlace: '   ',
        lat: 30.2672,
        lng: -97.7431,
        locationKind: LocationKind.CUSTOM_PIN,
      }),
    ).toEqual({
      hasCoords: true,
      kind: LocationKind.CUSTOM_PIN,
      label: PINNED_SPOT_LABEL,
    });
  });

  it('keeps custom label for named custom pins while preserving CUSTOM_PIN kind', () => {
    expect(
      resolveActivityLocationDisplay({
        venueOrPlace: 'North pier bench',
        lat: 30.2672,
        lng: -97.7431,
        locationKind: LocationKind.CUSTOM_PIN,
      }),
    ).toEqual({
      hasCoords: true,
      kind: LocationKind.CUSTOM_PIN,
      label: 'North pier bench',
    });
  });

  it('returns non-clickable TEXT_ONLY display when no coordinates exist', () => {
    expect(
      resolveActivityLocationDisplay({
        venueOrPlace: 'Rooftop hangout',
        locationKind: LocationKind.VENUE,
      }),
    ).toEqual({
      hasCoords: false,
      kind: LocationKind.TEXT_ONLY,
      label: 'Rooftop hangout',
    });
  });

  it('returns empty display when neither coordinates nor venue text exist', () => {
    expect(resolveActivityLocationDisplay({})).toEqual({
      hasCoords: false,
    });
  });
});
