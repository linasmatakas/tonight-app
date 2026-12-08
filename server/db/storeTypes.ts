import type { StorageMode } from '#shared/schemas/system';
import type {
  ActivityCategory,
  ActivityVibe,
  AnonymousAuthor,
  AvatarColor,
  NotificationPreferences,
  PlanScope,
  TimeSlot,
  User,
} from '#shared/types';
import type { SessionRecord, StoredActivity } from '../types';

export const TONIGHT_SLOTS = [1, 2, 3] as const;

export interface CreateUserInput {
  email: string;
  displayName?: string;
  anonymousAlias: string;
  useAlias: boolean;
  isGuest: boolean;
  isEmailVerified?: boolean;
  avatarColor: AvatarColor;
  city?: string;
  notificationsEnabled: boolean;
  createdAt: Date;
}

export interface UpdateUserProfilePatch {
  displayName?: string;
  clearDisplayName?: boolean;
  anonymousAlias?: string;
  useAlias?: boolean;
  avatarColor?: AvatarColor;
  city?: string;
  syncDisplayNameOnActivities?: string;
}

export interface CreateActivityInput {
  userId: number;
  title: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  lat?: number;
  lng?: number;
  city?: string;
  region?: string;
  country?: string;
  scope?: PlanScope;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  usedAlias?: boolean;
  anonymousAuthor?: AnonymousAuthor;
  createdAt: Date;
  date: string;
}

export interface ActivityDetailBundle {
  activity: StoredActivity;
  plusOneUserIds: number[];
  authorUser?: User;
}

export interface ActivitiesSnapshotBundle {
  activities: StoredActivity[];
  plusOnes: Record<string, number[]>;
  usersById: Map<number, User>;
}

export interface TonightSlotActivity {
  slot: number;
  activity: StoredActivity;
  plusOneUserIds: number[];
  authorUser?: User;
}

export type AddOrJoinActivityOutcome =
  | {
      kind: 'already_joined';
      activity: StoredActivity;
      plusOneUserIds: number[];
      authorUser?: User;
      slot?: number;
      currentCount: number;
    }
  | { kind: 'limit_reached' }
  | {
      kind: 'joined';
      activity: StoredActivity;
      plusOneUserIds: number[];
      authorUser?: User;
      slot?: number;
      currentCount: number;
    }
  | {
      kind: 'created';
      activity: StoredActivity;
      plusOneUserIds: number[];
      authorUser?: User;
      slot?: number;
      currentCount: number;
    };

export type TogglePlusOneOutcome =
  | { kind: 'not_found' }
  | { kind: 'expired' }
  | { kind: 'limit_reached' }
  | {
      kind: 'updated';
      id: number;
      plusOnesCount: number;
      hasPlusOned: boolean;
      slot?: number;
      currentCount: number;
    };

export type DeleteActivityOutcome =
  | { kind: 'not_found' }
  | { kind: 'expired' }
  | { kind: 'forbidden' }
  | { kind: 'freed'; remainingCount: number }
  | { kind: 'deleted'; deletedId: number };

export interface ActivityStatsCounts {
  cityCount: number;
  regionCount: number;
  worldwideCount: number;
}

export interface PersistenceStore {
  readonly mode: StorageMode;
  ping(): Promise<boolean>;
  close(): Promise<void>;

  // Users
  listUsers(): Promise<User[]>;
  findUserByEmail(email: string): Promise<User | undefined>;
  findUserById(userId: number): Promise<User | undefined>;
  getPasswordHash(userId: number): Promise<string | undefined>;
  createUser(input: CreateUserInput, passwordHash: string): Promise<User>;
  updateUserProfile(userId: number, patch: UpdateUserProfilePatch): Promise<User | undefined>;
  updateUserNotifications(
    userId: number,
    enabled: boolean,
    settings: NotificationPreferences | undefined,
  ): Promise<User | undefined>;

  // Sessions
  createSession(token: string, record: SessionRecord): Promise<void>;
  getSessionWithUser(token: string): Promise<{ session: SessionRecord; user: User } | undefined>;
  touchSession(token: string, lastUsedAt: number, expiresAt: number): Promise<void>;
  deleteSession(token: string): Promise<boolean>;
  pruneExpiredSessions(now: number): Promise<void>;

  // Activities, Plus-Ones & Tonight Slots
  listActivitiesBundle(): Promise<ActivitiesSnapshotBundle>;
  listTestUsersWithPlans(): Promise<Array<{ user: User; plans: StoredActivity[] }>>;
  getActivityDetail(activityId: number): Promise<ActivityDetailBundle | undefined>;
  getUserTonightSlots(userId: number, userDate: string): Promise<TonightSlotActivity[]>;
  moveTonightSlot(userId: number, userDate: string, fromSlot: number, toSlot: number): Promise<TonightSlotActivity[]>;
  addOrJoinActivity(params: {
    user: User;
    input: CreateActivityInput;
    userTonightDate: string;
    preferredSlot?: number;
  }): Promise<AddOrJoinActivityOutcome>;
  togglePlusOne(params: {
    activityId: number;
    user: User;
    userTonightDate: string;
    referenceDate: Date;
  }): Promise<TogglePlusOneOutcome>;
  deleteOrLeaveActivity(params: {
    activityId: number;
    user: User;
    referenceDate: Date;
  }): Promise<DeleteActivityOutcome>;
  getActivityStats(city?: string, region?: string): Promise<ActivityStatsCounts>;
}
