import { ActivityCategory, ActivityVibe, PlanScope } from './category';
import { QueryParams } from './api';

export enum TimeSlotEnum {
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

export type TimeSlot = TimeSlotEnum | `${TimeSlotEnum}`;
export const TimeSlot = TimeSlotEnum;

export const TIME_SLOT_PRESETS = [
  TimeSlotEnum.ANYTIME,
  TimeSlotEnum.SLOT_6_00_PM,
  TimeSlotEnum.SLOT_6_30_PM,
  TimeSlotEnum.SLOT_7_00_PM,
  TimeSlotEnum.SLOT_7_30_PM,
  TimeSlotEnum.SLOT_8_00_PM,
  TimeSlotEnum.SLOT_8_30_PM,
  TimeSlotEnum.SLOT_9_00_PM,
  TimeSlotEnum.LATE_NIGHT,
  TimeSlotEnum.MIDNIGHT,
] as const;

export enum FeedSortOrderEnum {
  TRENDING = 'trending',
  NEWEST = 'newest',
  TIME_SLOT = 'time_slot',
}

export type FeedSortOrder = FeedSortOrderEnum | `${FeedSortOrderEnum}`;
export const FeedSortOrder = FeedSortOrderEnum;

export enum FeedViewModeEnum {
  GRID = 'grid',
  MAP = 'map',
}

export type FeedViewMode = FeedViewModeEnum | `${FeedViewModeEnum}`;
export const FeedViewMode = FeedViewModeEnum;

export interface AnonymousAuthor {
  alias: string; // e.g., "Neon Wanderer", "Midnight Reader", "Velvet Stargazer"
  avatarColor: string; // Tailwind color class or hex
  badgeIcon: string; // Lucide icon name or emoji
}

export interface Activity {
  id: number;
  userId: number; // Stored privately on server, never exposes email/real identity
  title: string;
  description?: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  lat?: number;
  lng?: number;
  city?: string;
  region?: string;
  country?: string;
  scope: PlanScope;
  timeSlot?: TimeSlot; // e.g., TimeSlot.SLOT_7_00_PM, TimeSlot.LATE_NIGHT, or undefined/empty for Anytime
  vibe: ActivityVibe;
  plusOnesCount: number;
  hasPlusOned?: boolean; // Evaluated for the current user
  isAuthor?: boolean; // Evaluated for current user
  usedAlias?: boolean; // Whether posted using anonymous alias (true) or display name (false)
  anonymousAuthor: AnonymousAuthor;
  createdAt: Date;
  date: string; // YYYY-MM-DD
  isExpired?: boolean; // True if concluded past 6:00 AM cutoff
}

export interface AddModalInitialData {
  title?: string;
  category?: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: { lat: number; lng: number };
  scope?: PlanScope;
}

export interface AddActivityPayload {
  title: string;
  description: string;
  category: ActivityCategory;
  scope?: PlanScope;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: { lat: number; lng: number };
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  city?: string;
  region?: string;
  useAlias?: boolean;
}

export interface TonightCutoffRemaining {
  hours: number;
  minutes: number;
  cutoffDate: Date;
}

export interface FetchActivitiesParams extends QueryParams {
  scope: string;
  city: string;
  region?: string;
  category: string;
  sort: string;
  userDate: string;
  q?: string;
  includePast?: boolean;
}

export interface GetActivitiesResponse {
  activities: Activity[];
  activeTonightDate?: string;
  cutoffHoursRemaining?: number;
  mySlotsUsed?: number;
  maxSlots?: number;
}

export interface GetMyTonightActivitiesResponse {
  activities: Activity[];
}

export interface AddActivityRequest extends AddActivityPayload {
  date?: string;
  city?: string;
  region?: string;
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
  currentCount?: number;
  remaining?: number;
}

export interface DeleteActivityResponse {
  keptForOthers?: boolean;
  freedSlot?: boolean;
  deletedId?: number;
  remainingCount?: number;
}

export interface AdoptIdeaResponse {
  activity: Activity;
}

