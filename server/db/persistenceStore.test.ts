import { describe, expect, it, vi } from 'vitest';
import { AvatarColor, CityCategory, FeedSortOrder, PlanScope, PlusOneAction, ScopeFilter } from '#shared/types';
import { MAX_HEX_ZOOM } from '../utils/hexGrid';
import { PostgresPersistenceStore } from './postgresAdapter';

describe('PostgresPersistenceStore', () => {
  it('omits id on createUser so PostgreSQL IDENTITY generates it and normalizes missing nullable fields', async () => {
    const insertedValues: unknown[] = [];
    const returningMock = vi.fn().mockResolvedValue([
      {
        id: 42,
        email: 'pg@example.com',
        displayName: undefined,
        anonymousAlias: 'Electric Owl',
        useAlias: true,
        isGuest: false,
        isEmailVerified: true,
        avatarColor: 'invalid-color',
        city: 'New York',
        cityRegion: 'New York',
        cityCountry: 'United States',
        cityLat: 40.7128,
        cityLng: -74.006,
        passwordHash: 'hash-42',
        notificationsEnabled: false,
        notificationSettings: undefined,
        createdAt: new Date('2026-12-07T19:00:00.000Z'),
      },
    ]);

    const fakeOrm = {
      insert: vi.fn(() => ({
        values: vi.fn((vals: unknown) => {
          insertedValues.push(vals);
          return { returning: returningMock };
        }),
      })),
      execute: vi.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }),
    };

    const closeMock = vi.fn().mockResolvedValue(undefined);
    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      closeMock,
    );

    expect(await store.ping()).toBe(true);

    const user = await store.users.create(
      {
        email: 'pg@example.com',
        anonymousAlias: 'Electric Owl',
        useAlias: true,
        isGuest: false,
        isEmailVerified: true,
        avatarColor: AvatarColor.CYAN,
        city: 'New York',
        cityRegion: 'New York',
        cityCountry: 'United States',
        cityLat: 40.7128,
        cityLng: -74.006,
        notificationsEnabled: false,
        createdAt: new Date('2026-12-07T19:00:00.000Z'),
      },
      'hash-42',
    );

    expect(user.id).toBe(42);
    expect(user.avatarColor).toBe(AvatarColor.VIOLET);
    expect(user.displayName).toBeUndefined();
    expect(user.location).toEqual({
      city: 'New York',
      region: 'New York',
      country: 'United States',
      displayName: 'New York, United States',
      lat: 40.7128,
      lng: -74.006,
    });
    expect(insertedValues[0]).not.toHaveProperty('id');

    await store.close();
    expect(closeMock).toHaveBeenCalledOnce();
  });

  it('deletes sessions via RETURNING and reports whether a row was removed', async () => {
    const returningMock = vi
      .fn()
      .mockResolvedValueOnce([{ token: 'tok_abc' }])
      .mockResolvedValueOnce([]);
    const fakeOrm = {
      delete: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: returningMock,
        })),
      })),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    expect(await store.sessions.delete('tok_abc')).toBe(true);
    expect(await store.sessions.delete('tok_missing')).toBe(false);
  });

  it('detects alias/displayName conflicts via targeted SQL query and counts notification subscribers', async () => {
    const limitMock = vi
      .fn()
      .mockResolvedValueOnce([{ anonymousAlias: 'Neon Owl #12', displayName: 'Alice' }])
      .mockResolvedValueOnce([{ anonymousAlias: 'Other Owl #99', displayName: 'Alice' }])
      .mockResolvedValueOnce([]);

    const fakeOrm = {
      select: vi.fn((fields?: unknown) => ({
        from: vi.fn(() => ({
          where: vi.fn(() =>
            fields && typeof fields === 'object' && 'total' in fields
              ? Promise.resolve([{ total: 4 }])
              : { limit: limitMock },
          ),
        })),
      })),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const aliasHit = await store.users.findNameConflict('neon owl #12');
    expect(aliasHit.conflict).toBe(true);
    expect(aliasHit.message).toContain('alias');

    const displayHit = await store.users.findNameConflict('Alice');
    expect(displayHit.conflict).toBe(true);
    expect(displayHit.message).toContain('display name');

    const clear = await store.users.findNameConflict('UniqueName');
    expect(clear).toEqual({ conflict: false });

    expect(await store.users.countNotificationSubscribers()).toBe(4);
  });

  it('queries feed in SQL with limit+1 pagination, nextCursor, and skips plus-ones for anonymous callers', async () => {
    const limitSpy = vi.fn().mockResolvedValue([
      {
        id: 10,
        userId: 1,
        title: 'Late Jazz',
        category: CityCategory.LISTEN,
        venueOrPlace: 'Blue Note',
        venueAddress: undefined,
        lat: 40.73,
        lng: -74.0,
        city: 'New York',
        region: 'NY',
        country: 'US',
        scope: PlanScope.CITY,
        timeSlot: undefined,
        vibe: undefined,
        plusOnesCount: 5,
        usedAlias: true,
        anonymousAuthor: { alias: 'Neon Owl', avatarColor: AvatarColor.VIOLET },
        createdAt: new Date('2026-12-08T19:00:00.000Z'),
        date: '2026-12-08',
      },
      {
        id: 9,
        userId: 2,
        title: 'Ramen Bar',
        category: CityCategory.EAT,
        venueOrPlace: 'Ippudo',
        venueAddress: undefined,
        lat: 40.731,
        lng: -73.99,
        city: 'New York',
        region: 'NY',
        country: 'US',
        scope: PlanScope.CITY,
        timeSlot: undefined,
        vibe: undefined,
        plusOnesCount: 3,
        usedAlias: true,
        anonymousAuthor: { alias: 'Starlit Fox', avatarColor: AvatarColor.CYAN },
        createdAt: new Date('2026-12-08T18:00:00.000Z'),
        date: '2026-12-08',
      },
    ]);

    const fakeOrm = {
      select: vi.fn((fields?: unknown) => ({
        from: vi.fn(() => ({
          where: vi.fn(() => {
            if (fields && typeof fields === 'object' && 'total' in fields) {
              return Promise.resolve([{ total: 12 }]);
            }
            // Author lookup returns only page author (id: 1)
            const orderByObj = {
              orderBy: vi.fn(() => ({
                limit: limitSpy,
              })),
            };
            // Also make it thenable for `select().from(usersTable).where(inArray(...))`
            return Object.assign(
              Promise.resolve([
                {
                  id: 1,
                  email: 'a@example.com',
                  displayName: 'Alice',
                  anonymousAlias: 'Neon Owl',
                  useAlias: true,
                  isGuest: false,
                  isEmailVerified: true,
                  avatarColor: AvatarColor.VIOLET,
                  city: 'New York',
                  passwordHash: 'h',
                  notificationsEnabled: false,
                  notificationSettings: undefined,
                  createdAt: new Date('2026-12-08T10:00:00.000Z'),
                },
              ]),
              orderByObj,
            );
          }),
        })),
      })),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const result = await store.activities.queryFeed({
      scope: ScopeFilter.CITY,
      city: 'New York',
      category: 'all',
      normalizedQuery: '',
      includePast: false,
      unpinnedOnly: false,
      sort: FeedSortOrder.TRENDING,
      limit: 1,
      userTonightDate: '2026-12-08',
      currentUserId: undefined,
    });

    expect(limitSpy).toHaveBeenCalledWith(2);
    expect(result.totalCount).toBe(12);
    expect(result.activities).toHaveLength(1);
    expect(result.activities[0].id).toBe(10);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBeDefined();
    expect(result.plusOnes).toEqual({});
    expect(result.usersById.get(1)?.displayName).toBe('Alice');
  });

  it('uses slim SQL projection and skips plus-ones in GRID mode when >60 pinned plans match at low zoom', async () => {
    const slimRows = Array.from({ length: 65 }, (_, i) => ({
      id: i + 1,
      userId: 1,
      category: CityCategory.EAT,
      lat: 54.68 + i * 0.0001,
      lng: 25.28 + i * 0.0001,
      city: 'Vilnius',
      scope: PlanScope.CITY,
      timeSlot: undefined,
      plusOnesCount: 3,
      date: '2026-12-08',
    }));

    const selectSpy = vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn().mockResolvedValue(slimRows),
      })),
    }));

    const store = new PostgresPersistenceStore(
      { select: selectSpy } as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const result = await store.activities.queryMapCandidates({
      bounds: { north: 55, south: 54, east: 26, west: 25 },
      zoom: 3,
      scope: ScopeFilter.WORLDWIDE,
      normalizedQuery: '',
      includePast: false,
      userDate: '2026-12-08',
      currentUserId: 1,
    });

    // Exactly 1 slim query; no full-row refetch and no activity_plus_ones query
    expect(selectSpy).toHaveBeenCalledOnce();
    expect(result.activities).toHaveLength(65);
    expect(result.plusOnes).toEqual({});
  });

  it('fetches full rows and plus-ones at max zoom even when >60 pinned plans match (200-pin edge case)', async () => {
    const fullRows = Array.from({ length: 75 }, (_, i) => ({
      id: i + 1,
      userId: 1,
      title: `Spot ${i + 1}`,
      category: CityCategory.DRINK,
      venueOrPlace: `Bar ${i + 1}`,
      venueAddress: 'Main St 1',
      lat: 54.68 + i * 0.00001,
      lng: 25.28 + i * 0.00001,
      city: 'Vilnius',
      region: 'Vilnius County',
      country: 'Lithuania',
      scope: PlanScope.CITY,
      timeSlot: undefined,
      vibe: undefined,
      plusOnesCount: 4,
      usedAlias: true,
      anonymousAuthor: { alias: 'Neon Owl', avatarColor: AvatarColor.VIOLET },
      createdAt: new Date('2026-12-08T19:00:00.000Z'),
      date: '2026-12-08',
    }));

    const selectSpy = vi
      .fn()
      .mockImplementationOnce(() => ({
        from: vi.fn(() => ({
          where: vi.fn().mockResolvedValue(fullRows),
        })),
      }))
      .mockImplementationOnce(() => ({
        from: vi.fn(() => ({
          where: vi.fn().mockResolvedValue([{ activityId: 1, userId: 7 }]),
        })),
      }));

    const store = new PostgresPersistenceStore(
      { select: selectSpy } as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const result = await store.activities.queryMapCandidates({
      bounds: { north: 55, south: 54, east: 26, west: 25 },
      zoom: MAX_HEX_ZOOM,
      scope: ScopeFilter.CITY,
      city: 'Vilnius',
      normalizedQuery: '',
      includePast: false,
      userDate: '2026-12-08',
      currentUserId: 7,
    });

    expect(selectSpy).toHaveBeenCalledTimes(2);
    expect(result.activities).toHaveLength(75);
    expect(result.activities[0].title).toBe('Spot 1');
    expect(result.plusOnes['1']).toEqual([7]);
  });

  it('keeps an already-joined plan intact and flags alreadyJoined when togglePlusOne uses PlusOneAction.JOIN', async () => {
    const deleteSpy = vi.fn();
    const updateSpy = vi.fn();

    let selectCall = 0;
    const tx = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => {
            selectCall += 1;
            if (selectCall === 1) {
              return {
                limit: vi.fn().mockResolvedValue([
                  {
                    id: 55,
                    userId: 7,
                    title: 'Late Jazz',
                    category: CityCategory.LISTEN,
                    venueOrPlace: 'Blue Note',
                    venueAddress: undefined,
                    lat: 40.73,
                    lng: -74.0,
                    city: 'New York',
                    region: 'NY',
                    country: 'US',
                    scope: PlanScope.CITY,
                    timeSlot: undefined,
                    vibe: undefined,
                    plusOnesCount: 2,
                    usedAlias: true,
                    anonymousAuthor: { alias: 'Neon Owl', avatarColor: AvatarColor.VIOLET },
                    createdAt: new Date('2026-12-08T19:00:00.000Z'),
                    date: '2026-12-08',
                  },
                ]),
              };
            }
            if (selectCall === 2) {
              // activityPlusOnesTable: user 7 already joined
              return Promise.resolve([{ userId: 7 }, { userId: 9 }]);
            }
            if (selectCall === 3) {
              // assignSlotInTx -> userSlotsTable existing slot
              return Promise.resolve([{ slot: 2, activityId: 55 }]);
            }
            if (selectCall === 4) {
              // countUserTodayActivities -> authored
              return Promise.resolve([{ id: 55 }]);
            }
            // countUserTodayActivities -> plusOned
            return {
              innerJoin: vi.fn(() => ({
                where: vi.fn().mockResolvedValue([{ id: 55 }]),
              })),
            };
          }),
          innerJoin: vi.fn(() => ({
            where: vi.fn().mockResolvedValue([{ id: 55 }]),
          })),
        })),
      })),
      delete: deleteSpy,
      update: updateSpy,
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
        })),
      })),
    };

    const fakeOrm = {
      transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => await cb(tx)),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const outcome = await store.activities.togglePlusOne({
      activityId: 55,
      user: {
        id: 7,
        email: 'member@example.com',
        anonymousAlias: 'Neon Owl',
        useAlias: true,
        isGuest: false,
        avatarColor: AvatarColor.VIOLET,
        location: {
          city: 'New York',
          region: 'New York',
          country: 'United States',
          displayName: 'New York, United States',
          lat: 40.7128,
          lng: -74.006,
        },
        notificationsEnabled: false,
        createdAt: new Date('2026-12-08T10:00:00.000Z'),
      },
      userTonightDate: '2026-12-08',
      referenceDate: new Date('2026-12-08T20:00:00.000Z'),
      action: PlusOneAction.JOIN,
    });

    expect(deleteSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(outcome).toEqual({
      kind: 'updated',
      id: 55,
      plusOnesCount: 2,
      hasPlusOned: true,
      alreadyJoined: true,
      slot: 2,
      currentCount: 1,
    });
  });

  it('returns false from ping when PostgreSQL execute rejects', async () => {
    const fakeOrm = {
      execute: vi.fn().mockRejectedValue(new Error('connection refused')),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    expect(await store.ping()).toBe(false);
  });

  it('scrubs PII, revokes sessions/slots/active +1s, and anonymizes plans in users.deleteAsGhost', async () => {
    const deleteWhereSpy = vi.fn().mockResolvedValue(undefined);
    const updateSetPayloads: Record<string, unknown>[] = [];
    let selectCall = 0;

    const tx = {
      select: vi.fn(() => ({
        from: vi.fn(() => {
          selectCall += 1;
          if (selectCall === 1) {
            return {
              where: vi.fn(() => ({
                limit: vi.fn().mockResolvedValue([{ id: 7 }]),
              })),
            };
          }
          return {
            innerJoin: vi.fn(() => ({
              where: vi.fn().mockResolvedValue([{ activityId: 55 }, { activityId: 56 }]),
            })),
          };
        }),
      })),
      delete: vi.fn(() => ({
        where: deleteWhereSpy,
      })),
      update: vi.fn(() => ({
        set: vi.fn((payload: Record<string, unknown>) => {
          updateSetPayloads.push(payload);
          return {
            where: vi.fn().mockResolvedValue(undefined),
          };
        }),
      })),
    };

    const fakeOrm = {
      transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      async () => undefined,
    );

    const deleted = await store.users.deleteAsGhost(7, '2026-12-13');
    expect(deleted).toBe(true);
    // Deletes: sessions, user_slots, active activity_plus_ones
    expect(deleteWhereSpy).toHaveBeenCalledTimes(3);
    // Updates: decrement plusOnesCount, anonymize authored activities, scrub user PII
    expect(updateSetPayloads).toHaveLength(3);
    expect(updateSetPayloads[1]).toEqual({
      usedAlias: true,
      anonymousAuthor: {
        alias: 'Former Night Owl',
        avatarColor: AvatarColor.ZINC,
      },
    });
    expect(updateSetPayloads[2]).toMatchObject({
      email: 'deleted-7@deleted.invalid',
      anonymousAlias: 'Former Night Owl',
      useAlias: true,
      isEmailVerified: false,
      avatarColor: AvatarColor.ZINC,
      passwordHash: '',
      notificationsEnabled: false,
    });
    expect(updateSetPayloads[2].deletedAt).toBeInstanceOf(Date);
  });
});
