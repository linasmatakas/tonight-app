import { ActivityCategory, ActivityVibe, PlanScope, ScopeFilter, CategoryFilter } from './category';
import { AvatarColor } from './ui';
import { QueryParams } from './api';
import { Coordinates } from './places';

export enum TimeSlot {
  ANYTIME = 'Anytime',
  SLOT_6_00_PM = '6:00 PM',
  SLOT_6_30_PM = '6:30 PM',
  SLOT_7_00_PM = '7:00 PM',
  SLOT_7_30_PM = '7:30 PM',
  SLOT_8_00_PM = '8:00 PM',
  SLOT_8_30_PM = '8:30 PM',
  SLOT_9_00_PM = '9:00 PM',
  LATE_NIGHT = 'Late Night',
  MIDNIGHT = 'Midnight',
}

export const TIME_SLOT_PRESETS = [
  TimeSlot.ANYTIME,
  TimeSlot.SLOT_6_00_PM,
  TimeSlot.SLOT_6_30_PM,
  TimeSlot.SLOT_7_00_PM,
  TimeSlot.SLOT_7_30_PM,
  TimeSlot.SLOT_8_00_PM,
  TimeSlot.SLOT_8_30_PM,
  TimeSlot.SLOT_9_00_PM,
  TimeSlot.LATE_NIGHT,
  TimeSlot.MIDNIGHT,
] as const;

export enum FeedSortOrder {
  TRENDING = 'trending',
  NEWEST = 'newest',
  TIME_SLOT = 'time_slot',
}

export enum FeedViewMode {
  GRID = 'grid',
  MAP = 'map',
}

export enum FeedWaveStatus {
  IDLE = 'idle',
  COUNTDOWN = 'countdown',
  LOADING = 'loading',
  PAUSED = 'paused',
  ERROR = 'error',
  COMPLETE = 'complete',
}

export interface FeedWaveMilestone {
  seenCount: number;
  totalCount: number;
}

export enum ActivityCardMode {
  CARD = 'card',
  DETAIL = 'detail',
}

export interface AnonymousAuthor {
  alias: string; // e.g., "Neon Wanderer", "Midnight Reader", "Velvet Stargazer"
  avatarColor: AvatarColor;
  badgeIcon: string; // Lucide icon name or emoji
}

export interface Activity {
  id: number;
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
  timeSlot?: TimeSlot; // e.g., TimeSlot.SLOT_7_00_PM, TimeSlot.LATE_NIGHT, or undefined/empty for Anytime
  vibe?: ActivityVibe;
  plusOnesCount: number;
  hasPlusOned?: boolean; // Evaluated for the current user
  isAuthor?: boolean; // Evaluated for current user
  usedAlias?: boolean; // Whether posted using anonymous alias (true) or display name (false)
  anonymousAuthor: AnonymousAuthor;
  createdAt: Date;
  date: string; // YYYY-MM-DD
  isExpired?: boolean; // True if concluded past 6:00 AM cutoff
  slot?: number; // Assigned itinerary slot (1..3) when returned in user's tonight itinerary
}

export interface AddModalInitialData {
  title?: string;
  category?: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: Coordinates;
  scope?: PlanScope;
  slot?: number;
}

export interface AddActivityRequest {
  title: string;
  category: ActivityCategory;
  scope?: PlanScope;
  venueOrPlace?: string;
  venueAddress?: string;
  lat?: number;
  lng?: number;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  city?: string;
  region?: string;
  useAlias?: boolean;
  date?: string;
  slot?: number;
}

export interface MoveTonightSlotRequest {
  fromSlot: number;
  toSlot: number;
  userDate?: string;
}

export interface TonightCutoffRemaining {
  hours: number;
  minutes: number;
  cutoffDate: Date;
}

export interface FetchActivitiesParams extends QueryParams {
  scope: ScopeFilter;
  city: string;
  region?: string;
  category: CategoryFilter;
  sort: FeedSortOrder;
  userDate: string;
  q?: string;
  includePast?: boolean;
  limit?: number;
  cursor?: string;
}

export interface GetActivitiesResponse {
  activities: Activity[];
  totalCount?: number;
  hasMore?: boolean;
  nextCursor?: string;
  activeTonightDate?: string;
  cutoffHoursRemaining?: number;
  mySlotsUsed?: number;
  maxSlots?: number;
}

export interface GetMyTonightActivitiesResponse {
  activities: Activity[];
}

export interface GetActivityByIdResponse {
  activity: Activity;
}

export interface AddActivityResponse {
  activity: Activity;
  currentCount?: number;
  remaining?: number;
}

export interface TogglePlusOneResponse {
  id?: number;
  hasPlusOned: boolean;
  plusOnesCount: number;
  inMyTonight?: boolean;
  slot?: number;
  currentCount?: number;
  remaining?: number;
}

export interface DeleteActivityResponse {
  keptForOthers?: boolean;
  freedSlot?: boolean;
  deletedId?: number;
  remainingCount?: number;
}
