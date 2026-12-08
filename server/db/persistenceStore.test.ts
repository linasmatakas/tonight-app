import { describe, expect, it, vi } from 'vitest';
import { AvatarColor, CityCategory, FeedSortOrder, PlanScope, ScopeFilter } from '#shared/types';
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
        city: undefined,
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
        notificationsEnabled: false,
        createdAt: new Date('2026-12-07T19:00:00.000Z'),
      },
      'hash-42',
    );

    expect(user.id).toBe(42);
    expect(user.avatarColor).toBe(AvatarColor.VIOLET);
    expect(user.displayName).toBeUndefined();
    expect(user.city).toBeUndefined();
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
        category: CityCategory.MUSIC,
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
        anonymousAuthor: { alias: 'Neon Owl', avatarColor: AvatarColor.VIOLET, badgeIcon: 'Sparkles' },
        createdAt: new Date('2026-12-08T19:00:00.000Z'),
        date: '2026-12-08',
      },
      {
        id: 9,
        userId: 2,
        title: 'Ramen Bar',
        category: CityCategory.DINING,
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
        anonymousAuthor: { alias: 'Starlit Fox', avatarColor: AvatarColor.CYAN, badgeIcon: 'Sparkles' },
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
});
