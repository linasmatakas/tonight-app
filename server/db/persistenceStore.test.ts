import { describe, expect, it, vi } from 'vitest';
import { StorageMode } from '#shared/schemas/system';
import {
  AvatarColor,
  CityCategory,
  NotificationFrequency,
  NotificationPermissionState,
  NotificationTime,
  PlanScope,
} from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import type { DbSchema } from '../types';
import { normalizeAvatarColor } from './jsonAdapter';
import { JsonPersistenceStore } from './jsonStore';
import { PostgresPersistenceStore } from './postgresAdapter';

function createEmptyState(): DbSchema {
  return {
    activities: [],
    users: [],
    plusOnes: {},
    userSlots: {},
    tokens: {},
    passwords: {},
    verificationCodes: {},
  };
}

describe('JsonPersistenceStore', () => {
  it('creates users, updates profiles with activity displayName sync, and manages sessions', async () => {
    const state = createEmptyState();
    const persistSpy = vi.fn();
    const store = new JsonPersistenceStore(state, persistSpy);

    expect(store.mode).toBe(StorageMode.JSON);
    expect(await store.ping()).toBe(true);

    const alice = await store.createUser(
      {
        email: 'alice@example.com',
        displayName: 'Alice',
        anonymousAlias: 'Neon Fox',
        useAlias: false,
        isGuest: false,
        isEmailVerified: true,
        avatarColor: AvatarColor.VIOLET,
        city: 'Vilnius',
        notificationsEnabled: false,
        createdAt: new Date('2026-12-07T18:00:00.000Z'),
      },
      'hashed-pw-1',
    );

    expect(alice.id).toBe(1);
    expect(await store.findUserByEmail('ALICE@example.com')).toEqual(alice);
    expect(await store.getPasswordHash(alice.id)).toBe('hashed-pw-1');

    // Create a non-alias activity, then update displayName and verify sync
    const today = '2026-12-07';
    const created = await store.addOrJoinActivity({
      user: alice,
      userTonightDate: today,
      input: {
        userId: alice.id,
        title: 'Vinyl Listening Bar',
        category: CityCategory.MUSIC,
        city: 'Vilnius',
        scope: PlanScope.CITY,
        usedAlias: false,
        anonymousAuthor: { alias: 'Alice', avatarColor: AvatarColor.VIOLET, badgeIcon: 'Sparkles' },
        createdAt: new Date('2026-12-07T18:10:00.000Z'),
        date: today,
      },
    });
    expect(created.kind).toBe('created');

    const updatedAlice = await store.updateUserProfile(alice.id, {
      displayName: 'Alice M.',
      syncDisplayNameOnActivities: 'Alice M.',
    });
    expect(updatedAlice?.displayName).toBe('Alice M.');
    const detail = await store.getActivityDetail(1);
    expect(detail?.activity.anonymousAuthor?.alias).toBe('Alice M.');

    // Notification preferences enable + disable
    const withNotifs = await store.updateUserNotifications(alice.id, true, {
      time: NotificationTime.KICKOFF_1800,
      frequency: NotificationFrequency.DAILY,
      browserPermission: NotificationPermissionState.GRANTED,
      timezone: 'Europe/Vilnius',
    });
    expect(withNotifs?.notificationsEnabled).toBe(true);
    expect(withNotifs?.notificationSettings?.timezone).toBe('Europe/Vilnius');

    const disabledNotifs = await store.updateUserNotifications(alice.id, false, undefined);
    expect(disabledNotifs?.notificationsEnabled).toBe(false);
    expect(disabledNotifs?.notificationSettings).toBeUndefined();

    // Sessions lifecycle
    const now = Date.now();
    await store.createSession('tok_valid', {
      userId: alice.id,
      createdAt: now,
      expiresAt: now + 60_000,
      lastUsedAt: now,
    });
    await store.createSession('tok_expired', {
      userId: alice.id,
      createdAt: now - 10_000,
      expiresAt: now - 1,
      lastUsedAt: now - 10_000,
    });

    const sessionLookup = await store.getSessionWithUser('tok_valid');
    expect(sessionLookup?.user.id).toBe(alice.id);

    await store.pruneExpiredSessions(now);
    expect(await store.getSessionWithUser('tok_expired')).toBeUndefined();
    expect(await store.deleteSession('tok_valid')).toBe(true);
    expect(await store.deleteSession('tok_valid')).toBe(false);
    expect(persistSpy).toHaveBeenCalled();
  });

  it('enforces 3-plan limit, joins duplicates, swaps slots, and transfers authorship on leave/delete', async () => {
    const state = createEmptyState();
    const store = new JsonPersistenceStore(state, () => undefined);
    const today = '2026-12-07';
    const refDate = stringToDate(today, true);

    const alice = await store.createUser(
      {
        email: 'alice@example.com',
        anonymousAlias: 'Night Owl',
        useAlias: true,
        isGuest: false,
        avatarColor: AvatarColor.VIOLET,
        notificationsEnabled: false,
        createdAt: new Date(),
      },
      'h1',
    );
    const bob = await store.createUser(
      {
        email: 'bob@example.com',
        displayName: 'Bob',
        anonymousAlias: 'Neon Cat',
        useAlias: true,
        isGuest: false,
        avatarColor: AvatarColor.CYAN,
        notificationsEnabled: false,
        createdAt: new Date(),
      },
      'h2',
    );

    const p1 = await store.addOrJoinActivity({
      user: alice,
      userTonightDate: today,
      preferredSlot: 1,
      input: {
        userId: alice.id,
        title: 'Ramen Counter',
        category: CityCategory.DINING,
        city: 'Vilnius',
        region: 'Vilnius County',
        scope: PlanScope.CITY,
        createdAt: new Date(),
        date: today,
      },
    });
    expect(p1.kind).toBe('created');

    // Duplicate title in same city joins existing plan
    const bobJoins = await store.addOrJoinActivity({
      user: bob,
      userTonightDate: today,
      preferredSlot: 2,
      input: {
        userId: bob.id,
        title: 'ramen counter',
        category: CityCategory.DINING,
        city: 'vilnius',
        scope: PlanScope.CITY,
        createdAt: new Date(),
        date: today,
      },
    });
    expect(bobJoins.kind).toBe('joined');
    if (bobJoins.kind === 'joined') {
      expect(bobJoins.activity.plusOnesCount).toBe(2);
      expect(bobJoins.slot).toBe(2);
    }

    // Create 2 more plans for Alice, then verify 4th hits limit_reached
    await store.addOrJoinActivity({
      user: alice,
      userTonightDate: today,
      input: {
        userId: alice.id,
        title: 'Jazz Basement',
        category: CityCategory.MUSIC,
        city: 'Vilnius',
        scope: PlanScope.CITY,
        createdAt: new Date(),
        date: today,
      },
    });
    await store.addOrJoinActivity({
      user: alice,
      userTonightDate: today,
      input: {
        userId: alice.id,
        title: 'Late Gelato',
        category: CityCategory.DINING,
        city: 'Vilnius',
        scope: PlanScope.CITY,
        createdAt: new Date(),
        date: today,
      },
    });
    const fourth = await store.addOrJoinActivity({
      user: alice,
      userTonightDate: today,
      input: {
        userId: alice.id,
        title: 'Rooftop Drinks',
        category: CityCategory.DINING,
        city: 'Vilnius',
        scope: PlanScope.CITY,
        createdAt: new Date(),
        date: today,
      },
    });
    expect(fourth.kind).toBe('limit_reached');

    // Swap Alice's slot 1 and slot 3
    const swapped = await store.moveTonightSlot(alice.id, today, 1, 3);
    expect(swapped.find((s) => s.slot === 3)?.activity.title).toBe('Ramen Counter');
    expect(swapped.find((s) => s.slot === 1)?.activity.title).toBe('Late Gelato');

    // Alice deletes Ramen Counter -> authorship transfers to Bob instead of deleting
    const freed = await store.deleteOrLeaveActivity({
      activityId: 1,
      user: alice,
      referenceDate: refDate,
    });
    expect(freed).toEqual({ kind: 'freed', remainingCount: 1 });
    const afterTransfer = await store.getActivityDetail(1);
    expect(afterTransfer?.activity.userId).toBe(bob.id);
    expect(afterTransfer?.activity.anonymousAuthor?.alias).toBe('Neon Cat');

    // Bob leaves via togglePlusOne -> last planner gone, activity deleted
    const bobLeaves = await store.togglePlusOne({
      activityId: 1,
      user: bob,
      userTonightDate: today,
      referenceDate: refDate,
    });
    expect(bobLeaves.kind).toBe('updated');
    if (bobLeaves.kind === 'updated') {
      expect(bobLeaves.hasPlusOned).toBe(false);
    }
    expect(await store.getActivityDetail(1)).toBeUndefined();

    const stats = await store.getActivityStats('Vilnius', 'Vilnius County');
    expect(stats.cityCount).toBe(2);
    expect(stats.worldwideCount).toBe(2);
  });
});

describe('PostgresPersistenceStore', () => {
  it('omits id on createUser so PostgreSQL IDENTITY generates it and normalizes SQL nulls', async () => {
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
        avatarColor: AvatarColor.CYAN,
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
      normalizeAvatarColor,
      closeMock,
    );

    expect(store.mode).toBe(StorageMode.POSTGRES);
    expect(await store.ping()).toBe(true);

    const user = await store.createUser(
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
    expect(user.displayName).toBeUndefined();
    expect(user.city).toBeUndefined();
    expect(insertedValues[0]).not.toHaveProperty('id');

    await store.close();
    expect(closeMock).toHaveBeenCalledOnce();
  });

  it('returns false from ping when PostgreSQL execute rejects', async () => {
    const fakeOrm = {
      execute: vi.fn().mockRejectedValue(new Error('connection refused')),
    };

    const store = new PostgresPersistenceStore(
      fakeOrm as unknown as ConstructorParameters<typeof PostgresPersistenceStore>[0],
      normalizeAvatarColor,
      async () => undefined,
    );

    expect(await store.ping()).toBe(false);
  });
});
