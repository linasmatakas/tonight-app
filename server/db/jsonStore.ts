import { StorageMode } from '#shared/schemas/system';
import { AvatarColor, type NotificationPreferences, type User } from '#shared/types';
import { stringToDate } from '#shared/utils/date';
import { isActivityExpired } from '#shared/utils/tonightCycle';
import type { DbSchema, SessionRecord, StoredActivity } from '../types';
import {
  TONIGHT_SLOTS,
  type ActivitiesSnapshotBundle,
  type ActivityDetailBundle,
  type ActivityStatsCounts,
  type AddOrJoinActivityOutcome,
  type CreateActivityInput,
  type CreateUserInput,
  type DeleteActivityOutcome,
  type PersistenceStore,
  type TogglePlusOneOutcome,
  type TonightSlotActivity,
  type UpdateUserProfilePatch,
} from './storeTypes';

const getSlotKey = (userId: number, userDate: string) => `${userId}:${userDate}`;

function getNextId(ids: number[]): number {
  const numericIds = ids.filter((n) => typeof n === 'number' && !Number.isNaN(n) && n > 0);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

export class JsonPersistenceStore implements PersistenceStore {
  public readonly mode = StorageMode.JSON;

  constructor(
    private readonly state: DbSchema,
    private readonly persistFn: (snapshot: DbSchema) => void,
  ) {}

  private persist(): void {
    this.persistFn(this.state);
  }

  private getUserTodayActivities(userId: number, userDate: string): StoredActivity[] {
    return this.state.activities.filter(
      (a) => a.date === userDate && (a.userId === userId || (this.state.plusOnes[String(a.id)] ?? []).includes(userId)),
    );
  }

  private assignUserSlot(
    userId: number,
    userDate: string,
    activityId: number,
    preferredSlot?: number,
  ): number | undefined {
    const key = getSlotKey(userId, userDate);
    const map = (this.state.userSlots[key] ??= {});
    const existing = TONIGHT_SLOTS.find((s) => map[String(s)] === activityId);
    if (existing !== undefined) {
      return existing;
    }
    const target =
      preferredSlot !== undefined && !map[String(preferredSlot)]
        ? preferredSlot
        : TONIGHT_SLOTS.find((s) => !map[String(s)]);
    if (target !== undefined) {
      map[String(target)] = activityId;
    }
    return target;
  }

  private clearUserSlot(userId: number, userDate: string, activityId: number): void {
    const key = getSlotKey(userId, userDate);
    const map = this.state.userSlots[key];
    if (!map) {
      return;
    }
    for (const s of Object.keys(map)) {
      if (map[s] === activityId) {
        delete map[s];
      }
    }
    if (Object.keys(map).length === 0) {
      delete this.state.userSlots[key];
    }
  }

  private clearActivitySlots(userDate: string, activityId: number): void {
    const suffix = `:${userDate}`;
    for (const key of Object.keys(this.state.userSlots)) {
      if (key.endsWith(suffix)) {
        const userId = Number(key.slice(0, key.indexOf(':')));
        this.clearUserSlot(userId, userDate, activityId);
      }
    }
  }

  private transferAuthorIfNeeded(activity: StoredActivity, leavingUserId: number, remainingPlanners: number[]): void {
    if (activity.userId !== leavingUserId) {
      return;
    }
    const nextAuthorId = remainingPlanners[0];
    activity.userId = nextAuthorId;
    const nextAuthorUser = this.state.users.find((u) => u.id === nextAuthorId);
    if (nextAuthorUser) {
      const useAlias = nextAuthorUser.useAlias !== false;
      activity.usedAlias = useAlias;
      const authorDisplay = useAlias
        ? nextAuthorUser.anonymousAlias || 'Anonymous Night Owl'
        : nextAuthorUser.displayName || nextAuthorUser.email.split('@')[0];
      activity.anonymousAuthor = {
        alias: authorDisplay,
        avatarColor: nextAuthorUser.avatarColor || AvatarColor.VIOLET,
        badgeIcon: activity.anonymousAuthor?.badgeIcon || 'Sparkles',
      };
    }
  }

  async ping(): Promise<boolean> {
    return Array.isArray(this.state.activities) && Array.isArray(this.state.users);
  }

  async close(): Promise<void> {
    // No persistent connections to close in JSON mode
  }

  async listUsers(): Promise<User[]> {
    return [...this.state.users];
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const target = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === target);
  }

  async findUserById(userId: number): Promise<User | undefined> {
    return this.state.users.find((u) => u.id === userId);
  }

  async getPasswordHash(userId: number): Promise<string | undefined> {
    return this.state.passwords[String(userId)];
  }

  async createUser(input: CreateUserInput, passwordHash: string): Promise<User> {
    const nextId = getNextId(this.state.users.map((u) => u.id));
    const newUser: User = {
      id: nextId,
      email: input.email,
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      anonymousAlias: input.anonymousAlias,
      useAlias: input.useAlias,
      isGuest: input.isGuest,
      ...(input.isEmailVerified !== undefined ? { isEmailVerified: input.isEmailVerified } : {}),
      avatarColor: input.avatarColor,
      ...(input.city !== undefined ? { city: input.city } : {}),
      notificationsEnabled: input.notificationsEnabled,
      createdAt: input.createdAt,
    };
    this.state.users.push(newUser);
    this.state.passwords[String(newUser.id)] = passwordHash;
    this.persist();
    return newUser;
  }

  async updateUserProfile(userId: number, patch: UpdateUserProfilePatch): Promise<User | undefined> {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) {
      return undefined;
    }

    if (patch.clearDisplayName) {
      delete user.displayName;
    } else if (patch.displayName !== undefined) {
      user.displayName = patch.displayName;
    }

    if (patch.syncDisplayNameOnActivities !== undefined) {
      for (const act of this.state.activities) {
        if (act.userId === user.id && act.usedAlias === false) {
          if (!act.anonymousAuthor) {
            act.anonymousAuthor = {
              alias: patch.syncDisplayNameOnActivities,
              avatarColor: user.avatarColor,
              badgeIcon: 'Sparkles',
            };
          } else {
            act.anonymousAuthor.alias = patch.syncDisplayNameOnActivities;
          }
        }
      }
    }

    if (patch.anonymousAlias !== undefined) {
      user.anonymousAlias = patch.anonymousAlias;
    }
    if (patch.useAlias !== undefined) {
      user.useAlias = patch.useAlias;
    }
    if (patch.avatarColor !== undefined) {
      user.avatarColor = patch.avatarColor;
    }
    if (patch.city !== undefined) {
      user.city = patch.city;
    }

    this.persist();
    return user;
  }

  async updateUserNotifications(
    userId: number,
    enabled: boolean,
    settings: NotificationPreferences | undefined,
  ): Promise<User | undefined> {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) {
      return undefined;
    }
    user.notificationsEnabled = enabled;
    if (settings === undefined) {
      delete user.notificationSettings;
    } else {
      user.notificationSettings = settings;
    }
    this.persist();
    return user;
  }

  async createSession(token: string, record: SessionRecord): Promise<void> {
    this.state.tokens[token] = { ...record };
    this.persist();
  }

  async getSessionWithUser(token: string): Promise<{ session: SessionRecord; user: User } | undefined> {
    const session = this.state.tokens[token];
    if (!session) {
      return undefined;
    }
    const user = this.state.users.find((u) => u.id === session.userId);
    if (!user) {
      return undefined;
    }
    return { session, user };
  }

  async touchSession(token: string, lastUsedAt: number, expiresAt: number): Promise<void> {
    const session = this.state.tokens[token];
    if (session) {
      session.lastUsedAt = lastUsedAt;
      session.expiresAt = expiresAt;
    }
  }

  async deleteSession(token: string): Promise<boolean> {
    if (this.state.tokens[token]) {
      delete this.state.tokens[token];
      this.persist();
      return true;
    }
    return false;
  }

  async pruneExpiredSessions(now: number): Promise<void> {
    let pruned = false;
    for (const [key, entry] of Object.entries(this.state.tokens)) {
      if (now > entry.expiresAt) {
        delete this.state.tokens[key];
        pruned = true;
      }
    }
    if (pruned) {
      this.persist();
    }
  }

  async listActivitiesBundle(): Promise<ActivitiesSnapshotBundle> {
    const usersById = new Map<number, User>();
    for (const u of this.state.users) {
      usersById.set(u.id, u);
    }
    return {
      activities: [...this.state.activities],
      plusOnes: this.state.plusOnes,
      usersById,
    };
  }

  async listTestUsersWithPlans(): Promise<Array<{ user: User; plans: StoredActivity[] }>> {
    const testUsers = this.state.users.filter((u) => u.email.startsWith('test-user-'));
    return testUsers.map((user) => ({
      user,
      plans: this.state.activities.filter((a) => a.userId === user.id),
    }));
  }

  async getActivityDetail(activityId: number): Promise<ActivityDetailBundle | undefined> {
    const activity = this.state.activities.find((a) => a.id === activityId);
    if (!activity) {
      return undefined;
    }
    return {
      activity,
      plusOneUserIds: [...(this.state.plusOnes[String(activity.id)] ?? [])],
      authorUser: this.state.users.find((u) => u.id === activity.userId),
    };
  }

  async getUserTonightSlots(userId: number, userDate: string): Promise<TonightSlotActivity[]> {
    const map = this.state.userSlots[getSlotKey(userId, userDate)] ?? {};
    const results: TonightSlotActivity[] = [];
    for (const slot of TONIGHT_SLOTS) {
      const actId = map[String(slot)];
      if (actId === undefined) {
        continue;
      }
      const activity = this.state.activities.find((a) => a.id === actId && a.date === userDate);
      if (!activity) {
        continue;
      }
      results.push({
        slot,
        activity,
        plusOneUserIds: [...(this.state.plusOnes[String(activity.id)] ?? [])],
        authorUser: this.state.users.find((u) => u.id === activity.userId),
      });
    }
    return results;
  }

  async moveTonightSlot(
    userId: number,
    userDate: string,
    fromSlot: number,
    toSlot: number,
  ): Promise<TonightSlotActivity[]> {
    const map = this.state.userSlots[getSlotKey(userId, userDate)];
    if (map && fromSlot !== toSlot && map[String(fromSlot)] !== undefined) {
      const fromId = map[String(fromSlot)];
      const toId = map[String(toSlot)];
      map[String(toSlot)] = fromId;
      if (toId !== undefined) {
        map[String(fromSlot)] = toId;
      } else {
        delete map[String(fromSlot)];
      }
      this.persist();
    }
    return await this.getUserTonightSlots(userId, userDate);
  }

  async addOrJoinActivity(params: {
    user: User;
    input: CreateActivityInput;
    userTonightDate: string;
    preferredSlot?: number;
  }): Promise<AddOrJoinActivityOutcome> {
    const { user, input, userTonightDate, preferredSlot } = params;
    const userActivities = this.getUserTodayActivities(user.id, userTonightDate);
    const normalizedTitle = input.title.trim().toLowerCase();
    const targetCity = input.city?.trim().toLowerCase();

    const existingActivity = this.state.activities.find(
      (a) =>
        a.date === input.date &&
        (targetCity ? a.city?.toLowerCase() === targetCity : !a.city) &&
        a.title.trim().toLowerCase() === normalizedTitle,
    );

    if (existingActivity) {
      const actIdStr = String(existingActivity.id);
      const userPlusOnes = this.state.plusOnes[actIdStr] ?? [];
      const isAlreadyDoing = userPlusOnes.includes(user.id) || existingActivity.userId === user.id;

      if (isAlreadyDoing) {
        const slot = this.assignUserSlot(user.id, userTonightDate, existingActivity.id);
        return {
          kind: 'already_joined',
          activity: existingActivity,
          plusOneUserIds: [...userPlusOnes],
          authorUser: this.state.users.find((u) => u.id === existingActivity.userId),
          slot,
          currentCount: userActivities.length,
        };
      }

      if (userActivities.length >= 3) {
        return { kind: 'limit_reached' };
      }

      const planners = (this.state.plusOnes[actIdStr] ??= []);
      if (existingActivity.userId && !planners.includes(existingActivity.userId)) {
        planners.unshift(existingActivity.userId);
      }
      if (!planners.includes(user.id)) {
        planners.push(user.id);
      }
      existingActivity.plusOnesCount = planners.length;
      const slot = this.assignUserSlot(user.id, userTonightDate, existingActivity.id, preferredSlot);
      this.persist();

      return {
        kind: 'joined',
        activity: existingActivity,
        plusOneUserIds: [...planners],
        authorUser: this.state.users.find((u) => u.id === existingActivity.userId),
        slot,
        currentCount: userActivities.length + 1,
      };
    }

    if (userActivities.length >= 3) {
      return { kind: 'limit_reached' };
    }

    const newId = getNextId(this.state.activities.map((a) => a.id));
    const newActivity: StoredActivity = {
      id: newId,
      userId: input.userId,
      title: input.title,
      category: input.category,
      ...(input.venueOrPlace !== undefined ? { venueOrPlace: input.venueOrPlace } : {}),
      ...(input.venueAddress !== undefined ? { venueAddress: input.venueAddress } : {}),
      ...(input.lat !== undefined ? { lat: input.lat } : {}),
      ...(input.lng !== undefined ? { lng: input.lng } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.region !== undefined ? { region: input.region } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.scope !== undefined ? { scope: input.scope } : {}),
      ...(input.timeSlot !== undefined ? { timeSlot: input.timeSlot } : {}),
      ...(input.vibe !== undefined ? { vibe: input.vibe } : {}),
      plusOnesCount: 1,
      ...(input.usedAlias !== undefined ? { usedAlias: input.usedAlias } : {}),
      ...(input.anonymousAuthor !== undefined ? { anonymousAuthor: input.anonymousAuthor } : {}),
      createdAt: input.createdAt,
      date: input.date,
    };

    this.state.activities.unshift(newActivity);
    this.state.plusOnes[String(newId)] = [user.id];
    const slot = this.assignUserSlot(user.id, userTonightDate, newId, preferredSlot);
    this.persist();

    return {
      kind: 'created',
      activity: newActivity,
      plusOneUserIds: [user.id],
      authorUser: user,
      slot,
      currentCount: userActivities.length + 1,
    };
  }

  async togglePlusOne(params: {
    activityId: number;
    user: User;
    userTonightDate: string;
    referenceDate: Date;
  }): Promise<TogglePlusOneOutcome> {
    const { activityId, user, userTonightDate, referenceDate } = params;
    const activity = this.state.activities.find((a) => a.id === activityId);
    if (!activity) {
      return { kind: 'not_found' };
    }

    if (isActivityExpired(stringToDate(activity.date, true), referenceDate)) {
      return { kind: 'expired' };
    }

    const actIdStr = String(activity.id);
    const planners = (this.state.plusOnes[actIdStr] ??= []);
    if (activity.userId && !planners.includes(activity.userId)) {
      planners.unshift(activity.userId);
    }

    const userIndex = planners.indexOf(user.id);
    const userActivities = this.getUserTodayActivities(user.id, userTonightDate);
    let hasPlusOned: boolean;
    let assignedSlot: number | undefined;

    if (userIndex >= 0) {
      const remainingPlanners = planners.filter((uid) => uid !== user.id);
      if (remainingPlanners.length > 0) {
        this.state.plusOnes[actIdStr] = remainingPlanners;
        activity.plusOnesCount = remainingPlanners.length;
        this.clearUserSlot(user.id, activity.date, activity.id);
        this.transferAuthorIfNeeded(activity, user.id, remainingPlanners);
      } else {
        const actIdx = this.state.activities.findIndex((a) => a.id === activity.id);
        if (actIdx >= 0) {
          this.state.activities.splice(actIdx, 1);
        }
        delete this.state.plusOnes[actIdStr];
        this.clearActivitySlots(activity.date, activity.id);
      }
      hasPlusOned = false;
    } else {
      if (userActivities.length >= 3) {
        return { kind: 'limit_reached' };
      }
      planners.push(user.id);
      activity.plusOnesCount = planners.length;
      assignedSlot = this.assignUserSlot(user.id, activity.date, activity.id);
      hasPlusOned = true;
    }

    this.persist();
    const updatedUserActivities = this.getUserTodayActivities(user.id, userTonightDate);

    return {
      kind: 'updated',
      id: activity.id,
      plusOnesCount: activity.plusOnesCount,
      hasPlusOned,
      slot: assignedSlot,
      currentCount: updatedUserActivities.length,
    };
  }

  async deleteOrLeaveActivity(params: {
    activityId: number;
    user: User;
    referenceDate: Date;
  }): Promise<DeleteActivityOutcome> {
    const { activityId, user, referenceDate } = params;
    const index = this.state.activities.findIndex((a) => a.id === activityId);
    if (index < 0) {
      return { kind: 'not_found' };
    }

    const activity = this.state.activities[index];
    if (isActivityExpired(stringToDate(activity.date, true), referenceDate)) {
      return { kind: 'expired' };
    }

    const actIdStr = String(activity.id);
    const currentPlanners = new Set<number>(this.state.plusOnes[actIdStr] ?? []);
    if (activity.userId) {
      currentPlanners.add(activity.userId);
    }

    if (!currentPlanners.has(user.id)) {
      return { kind: 'forbidden' };
    }

    currentPlanners.delete(user.id);
    const remainingPlanners = Array.from(currentPlanners);

    if (remainingPlanners.length > 0) {
      this.state.plusOnes[actIdStr] = remainingPlanners;
      activity.plusOnesCount = remainingPlanners.length;
      this.transferAuthorIfNeeded(activity, user.id, remainingPlanners);
      this.clearUserSlot(user.id, activity.date, activity.id);
      this.persist();
      return { kind: 'freed', remainingCount: remainingPlanners.length };
    }

    this.state.activities.splice(index, 1);
    delete this.state.plusOnes[actIdStr];
    this.clearActivitySlots(activity.date, activity.id);
    this.persist();
    return { kind: 'deleted', deletedId: activity.id };
  }

  async getActivityStats(city?: string, region?: string): Promise<ActivityStatsCounts> {
    const cityCount = city
      ? this.state.activities.filter((a) => a.city && a.city.toLowerCase() === city.toLowerCase()).length
      : 0;
    const regionCount = region
      ? this.state.activities.filter(
          (a) =>
            (a.region && a.region.toLowerCase() === region.toLowerCase()) ||
            (city && a.city && a.city.toLowerCase() === city.toLowerCase()),
        ).length
      : cityCount;
    return {
      cityCount,
      regionCount,
      worldwideCount: this.state.activities.length,
    };
  }
}
