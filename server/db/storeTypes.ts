import type {
  ActivityCategory,
  ActivityVibe,
  AnonymousAuthor,
  AvatarColor,
  PlanScope,
  TimeSlot,
  User,
} from '#shared/types';
import type { StoredActivity } from '../types';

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
