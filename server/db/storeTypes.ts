import type {
  ActivityCategory,
  ActivityVibe,
  AnonymousAuthor,
  AvatarColor,
  FeedSortOrder,
  FeedTimeWindow,
  LocationKind,
  MapBounds,
  PlanScope,
  ScopeFilter,
  TimeSlot,
  User,
} from '#shared/types';
import type { StoredActivity } from '../types';
import type { ActivityCursorKey } from '../utils/activityCursor';

export const TONIGHT_SLOTS = [1, 2, 3] as const;

export interface CreateUserInput {
  email: string;
  displayName?: string;
  anonymousAlias: string;
  useAlias: boolean;
  isGuest: boolean;
  isEmailVerified?: boolean;
  avatarColor: AvatarColor;
  city: string;
  cityRegion: string;
  cityCountry: string;
  cityLat: number;
  cityLng: number;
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
  cityRegion?: string;
  cityCountry?: string;
  cityLat?: number;
  cityLng?: number;
  syncDisplayNameOnActivities?: string;
}

export interface CreateActivityInput {
  userId: number;
  title: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  locationKind?: LocationKind;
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

export type UpdateActivityInput = Omit<CreateActivityInput, 'userId' | 'createdAt' | 'date'>;

export interface ActivityDetailBundle {
  activity: StoredActivity;
  plusOneUserIds: number[];
  authorUser?: User;
}

export interface ActivityFeedQueryParams {
  scope: ScopeFilter;
  city: string;
  category: string;
  timeWindow?: FeedTimeWindow;
  normalizedQuery: string;
  includePast: boolean;
  unpinnedOnly: boolean;
  bounds?: MapBounds;
  sort: FeedSortOrder;
  cursor?: ActivityCursorKey;
  limit?: number;
  userTonightDate: string;
  currentUserId?: number;
}

export interface ActivityFeedQueryResult {
  activities: StoredActivity[];
  totalCount: number;
  hasMore: boolean;
  nextCursor?: string;
  plusOnes: Record<string, number[]>;
  usersById: Map<number, User>;
}

export interface ActivityMapQueryParams {
  bounds: MapBounds;
  zoom: number;
  scope: ScopeFilter;
  city?: string;
  category?: string;
  timeWindow?: FeedTimeWindow;
  normalizedQuery: string;
  includePast: boolean;
  userDate: string;
  currentUserId?: number;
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
      alreadyJoined?: boolean;
      slot?: number;
      currentCount: number;
    };

export type DeleteActivityOutcome =
  | { kind: 'not_found' }
  | { kind: 'expired' }
  | { kind: 'forbidden' }
  | { kind: 'freed'; remainingCount: number }
  | { kind: 'deleted'; deletedId: number };

export type UpdateActivityOutcome =
  | { kind: 'not_found' }
  | { kind: 'expired' }
  | { kind: 'forbidden' }
  | { kind: 'locked'; plusOnesCount: number }
  | { kind: 'scope_locked' }
  | { kind: 'wrong_city'; planCity: string }
  | {
      kind: 'updated';
      activity: StoredActivity;
      plusOneUserIds: number[];
      authorUser: User;
      slot?: number;
    };

export interface ActivityStatsCounts {
  cityCount: number;
  regionCount: number;
  worldwideCount: number;
}
