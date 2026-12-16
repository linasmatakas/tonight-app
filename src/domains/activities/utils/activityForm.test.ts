import { describe, expect, it } from 'vitest';
import {
  ActivityVibe,
  AvatarColor,
  CityCategory,
  HomeCategory,
  LocationKind,
  PlanScope,
  TimeSlot,
  type Activity,
  type User,
} from '#shared/types';
import {
  ActivityEditState,
  EDIT_LOCKED_TOOLTIP,
  EDIT_PLAN_TOOLTIP,
  getActivityEditState,
  getActivityEditTooltip,
  resolveActivityModalState,
} from './activityForm';

const baseUser: User = {
  id: 7,
  email: 'owl@example.com',
  anonymousAlias: 'Neon Owl',
  useAlias: false,
  isGuest: false,
  avatarColor: AvatarColor.VIOLET,
  location: {
    city: 'Portland',
    region: 'Oregon',
    country: 'United States',
    displayName: 'Portland, Oregon',
    lat: 45.5152,
    lng: -122.6784,
  },
  notificationsEnabled: false,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};

const baseActivity: Activity = {
  id: 42,
  title: 'Late-night ramen',
  category: CityCategory.EAT,
  venueOrPlace: 'Ramen Bar',
  venueAddress: '123 Main St',
  locationKind: LocationKind.VENUE,
  lat: 45.52,
  lng: -122.68,
  city: 'Portland',
  region: 'Oregon',
  country: 'United States',
  scope: PlanScope.CITY,
  timeSlot: TimeSlot.SLOT_8_00_PM,
  vibe: ActivityVibe.SOCIAL,
  plusOnesCount: 1,
  hasPlusOned: true,
  isAuthor: true,
  usedAlias: false,
  anonymousAuthor: { alias: 'Owl', avatarColor: AvatarColor.VIOLET },
  createdAt: new Date('2026-12-15T18:00:00.000Z'),
  date: '2026-12-15',
  isExpired: false,
  slot: 2,
};

describe('activityForm edit helpers', () => {
  it('computes ActivityEditState across authorship, expiry, joiners, city/region, and home scope', () => {
    expect(getActivityEditState({ ...baseActivity, isAuthor: false }, baseUser.location)).toBe(
      ActivityEditState.HIDDEN,
    );
    expect(getActivityEditState({ ...baseActivity, isExpired: true }, baseUser.location)).toBe(
      ActivityEditState.HIDDEN,
    );
    expect(getActivityEditState({ ...baseActivity, plusOnesCount: 2 }, baseUser.location)).toBe(
      ActivityEditState.LOCKED,
    );
    expect(getActivityEditState(baseActivity, { city: 'Seattle', region: 'Washington' })).toBe(
      ActivityEditState.WRONG_CITY,
    );
    expect(getActivityEditState(baseActivity, { city: 'Portland', region: 'Maine' })).toBe(
      ActivityEditState.WRONG_CITY,
    );
    expect(getActivityEditState(baseActivity, { city: 'portland', region: 'oregon' })).toBe(ActivityEditState.EDITABLE);
    expect(
      getActivityEditState(
        { ...baseActivity, scope: PlanScope.HOME, city: undefined, region: undefined },
        { city: 'Seattle', region: 'Washington' },
      ),
    ).toBe(ActivityEditState.EDITABLE);
  });

  it('returns the expected tooltip copy for each edit state', () => {
    expect(getActivityEditTooltip(ActivityEditState.LOCKED, 'Portland')).toBe(EDIT_LOCKED_TOOLTIP);
    expect(getActivityEditTooltip(ActivityEditState.WRONG_CITY, 'Portland')).toBe(
      'Switch back to Portland to edit this plan',
    );
    expect(getActivityEditTooltip(ActivityEditState.EDITABLE, 'Portland')).toBe(EDIT_PLAN_TOOLTIP);
  });

  it('resolves create and edit modal payloads into normalized form defaults', () => {
    const editState = resolveActivityModalState({ editActivity: baseActivity, slot: 1 }, baseUser);
    expect(editState).toEqual({
      editActivityId: 42,
      targetSlot: 1,
      defaultValues: {
        title: 'Late-night ramen',
        category: CityCategory.EAT,
        scope: PlanScope.CITY,
        venueOrPlace: 'Ramen Bar',
        venueAddress: '123 Main St',
        locationKind: LocationKind.VENUE,
        coords: { lat: 45.52, lng: -122.68 },
        timeSlot: TimeSlot.SLOT_8_00_PM,
        vibe: ActivityVibe.SOCIAL,
        useAlias: false,
      },
    });

    const createState = resolveActivityModalState(
      { scope: PlanScope.HOME, category: HomeCategory.WATCH, title: 'Movie night', slot: 3 },
      baseUser,
    );
    expect(createState).toEqual({
      editActivityId: undefined,
      targetSlot: 3,
      defaultValues: {
        title: 'Movie night',
        category: HomeCategory.WATCH,
        scope: PlanScope.HOME,
        venueOrPlace: '',
        venueAddress: '',
        locationKind: undefined,
        coords: undefined,
        timeSlot: TimeSlot.ANYTIME,
        vibe: ActivityVibe.CHILL,
        useAlias: false,
      },
    });
  });
});
