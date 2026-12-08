import { describe, expect, it, vi } from 'vitest';
import { AvatarColor } from '#shared/types';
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
