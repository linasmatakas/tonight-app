import { ActivityCategory, ActivityVibe, MapCategoryGroup, PlanScope, ScopeFilter } from './category';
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

export enum ActivityMapMode {
  GRID = 'grid',
  PINS = 'pins',
}

export enum FeedTimeWindow {
  ALL = 'all',
  EARLY = 'early',
  PRIME = 'prime',
  LATE = 'late',
}

export enum HexDensityTier {
  LOW = 'low',
  MID = 'mid',
  HOT = 'hot',
}

export enum LocationKind {
  VENUE = 'venue',
  CUSTOM_PIN = 'custom_pin',
  TEXT_ONLY = 'text_only',
}

export const MAX_MAP_PINS = 60;

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export type MapHexSliceCategory = MapCategoryGroup | ActivityCategory;

export interface MapHexCategorySlice {
  category: MapHexSliceCategory;
  share: number;
}

export interface MapHexCell {
  id: string;
  count: number;
  totalPeople: number;
  density: number;
  center: Coordinates;
  bounds: MapBounds;
  contentBounds?: MapBounds;
  hasNeighbors?: boolean;
  polygon: [number, number][];
  topCategory?: MapHexSliceCategory;
  categoryMix?: MapHexCategorySlice[];
  atMaxZoom?: boolean;
}

export interface MapPinItem {
  id: number;
  title: string;
  category: ActivityCategory;
  lat: number;
  lng: number;
  venueOrPlace?: string;
  venueAddress?: string;
  locationKind?: LocationKind;
  city?: string;
  scope?: PlanScope;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  plusOnesCount: number;
  hasPlusOned?: boolean;
  isAuthor?: boolean;
  anonymousAuthor: AnonymousAuthor;
  createdAt: Date;
  date: string;
  isExpired?: boolean;
}

export interface FetchActivitiesMapParams extends QueryParams {
  north: number;
  south: number;
  east: number;
  west: number;
  zoom: number;
  scope: ScopeFilter;
  city?: string;
  region?: string;
  category?: string;
  timeWindow?: FeedTimeWindow;
  userDate: string;
  q?: string;
  includePast?: boolean;
}

export interface GetActivitiesMapGridResponse {
  mode: ActivityMapMode.GRID;
  totalCount: number;
  totalInBounds: number;
  maxPins: number;
  atHomeCount: number;
  unpinnedCount: number;
  cells: MapHexCell[];
}

export interface GetActivitiesMapPinsResponse {
  mode: ActivityMapMode.PINS;
  totalCount: number;
  totalInBounds: number;
  maxPins: number;
  atHomeCount: number;
  unpinnedCount: number;
  pins: MapPinItem[];
}

export type GetActivitiesMapResponse = GetActivitiesMapGridResponse | GetActivitiesMapPinsResponse;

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
}

export interface Activity {
  id: number;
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

export interface CreateActivityModalPayload {
  editActivity?: undefined;
  title?: string;
  category?: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  locationKind?: LocationKind;
  coords?: Coordinates;
  scope?: PlanScope;
  slot?: number;
}

export interface EditActivityModalPayload {
  editActivity: Activity;
  slot?: number;
}

export type AddModalInitialData = CreateActivityModalPayload | EditActivityModalPayload;

export interface AddActivityRequest {
  title: string;
  category: ActivityCategory;
  scope?: PlanScope;
  venueOrPlace?: string;
  venueAddress?: string;
  locationKind?: LocationKind;
  lat?: number;
  lng?: number;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  useAlias?: boolean;
  date?: string;
  slot?: number;
}

export type UpdateActivityRequest = Omit<AddActivityRequest, 'date' | 'slot'> & {
  userDate?: string;
};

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
  category?: string;
  timeWindow?: FeedTimeWindow;
  sort: FeedSortOrder;
  userDate: string;
  q?: string;
  includePast?: boolean;
  unpinned?: boolean;
  bounds?: string;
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

export interface UpdateActivityResponse {
  activity: Activity;
}

export enum ActivityApiErrorCode {
  LIMIT_REACHED = 'LIMIT_REACHED',
  ACTIVITY_EXPIRED = 'ACTIVITY_EXPIRED',
  EDIT_LOCKED = 'EDIT_LOCKED',
}

export enum PlusOneAction {
  JOIN = 'join',
  LEAVE = 'leave',
}

export interface TogglePlusOneRequest {
  action: PlusOneAction;
  userDate?: string;
}

export interface TogglePlusOneResponse {
  id?: number;
  hasPlusOned: boolean;
  plusOnesCount: number;
  alreadyJoined?: boolean;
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
