export enum ScopeFilterEnum {
  HOME = 'home',
  CITY = 'city',
  REGION = 'region',
  WORLDWIDE = 'worldwide',
}

export type ScopeFilter = ScopeFilterEnum | `${ScopeFilterEnum}`;
export const ScopeFilter = ScopeFilterEnum;

export enum PlanScope {
  HOME = 'home',
  CITY = 'city',
}

export const SCOPE_FILTERS = [
  ScopeFilterEnum.HOME,
  ScopeFilterEnum.CITY,
  ScopeFilterEnum.REGION,
  ScopeFilterEnum.WORLDWIDE,
] as const;

// Matching categories for City & Worldwide (strictly public/external, no at-home categories)
export enum CityCategory {
  DINING = 'dining',
  NIGHTLIFE = 'nightlife',
  MUSIC = 'music',
  MOVIES = 'movies',
  OUTDOORS = 'outdoors',
  CULTURE = 'culture',
  GAMING = 'gaming',
}

// Simpler sub-categories tailored strictly for staying At Home
export enum HomeCategory {
  RELAX = 'relax',
  MOVIES = 'movies',
  COOKING = 'cooking',
  GAMING = 'gaming',
  MUSIC = 'music',
  CREATIVE = 'creative',
  COZY = 'cozy', // Backward compatibility alias for relax
}

export type ActivityCategory = CityCategory | HomeCategory | `${CityCategory}` | `${HomeCategory}`;

export enum ActivityVibeEnum {
  CHILL = 'chill',
  SOCIAL = 'social',
  ENERGETIC = 'energetic',
  ROMANTIC = 'romantic',
  SOLO = 'solo',
}

export type ActivityVibe = ActivityVibeEnum | `${ActivityVibeEnum}`;
export const ActivityVibe = ActivityVibeEnum;

export const ACTIVITY_VIBES = [
  ActivityVibeEnum.CHILL,
  ActivityVibeEnum.SOCIAL,
  ActivityVibeEnum.ENERGETIC,
  ActivityVibeEnum.ROMANTIC,
  ActivityVibeEnum.SOLO,
] as const;

export enum TimeSlotEnum {
  ANYTIME = 'Anytime',
  SLOT_6_00_PM = '6:00 PM',
  SLOT_6_30_PM = '6:30 PM',
  SLOT_7_00_PM = '7:00 PM',
  SLOT_7_30_PM = '7:30 PM',
  SLOT_8_00_PM = '8:00 PM',
  SLOT_8_30_PM = '8:30 PM',
  SLOT_9_00_PM = '9:00 PM',
  SLOT_9_30_PM = '9:30 PM',
  SLOT_10_00_PM = '10:00 PM',
  SLOT_10_30_PM = '10:30 PM',
  SLOT_11_00_PM = '11:00 PM',
  LATE_NIGHT = 'Late Night',
  MIDNIGHT = 'Midnight',
}

export type TimeSlot = TimeSlotEnum | `${TimeSlotEnum}`;
export const TimeSlot = TimeSlotEnum;

export const TIME_SLOT_PRESETS = [
  TimeSlotEnum.ANYTIME,
  TimeSlotEnum.SLOT_7_00_PM,
  TimeSlotEnum.SLOT_7_30_PM,
  TimeSlotEnum.SLOT_8_00_PM,
  TimeSlotEnum.SLOT_8_30_PM,
  TimeSlotEnum.SLOT_9_30_PM,
  TimeSlotEnum.SLOT_10_00_PM,
  TimeSlotEnum.LATE_NIGHT,
  TimeSlotEnum.MIDNIGHT,
] as const;

export enum SuggestionTypeEnum {
  PLACE = 'place',
  MOVIE = 'movie',
  ACTIVITY = 'activity',
}

export type SuggestionType = SuggestionTypeEnum | `${SuggestionTypeEnum}`;
export const SuggestionType = SuggestionTypeEnum;

export enum HomeLocationEnum {
  DEFAULT = 'At Home',
  HOME = 'Home',
}

export type HomeLocation = HomeLocationEnum | `${HomeLocationEnum}`;
export const HomeLocation = HomeLocationEnum;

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

export enum NotificationFrequencyEnum {
  DAILY = 'daily',
  WEEKENDS = 'weekends',
}

export type NotificationFrequency = NotificationFrequencyEnum | `${NotificationFrequencyEnum}`;
export const NotificationFrequency = NotificationFrequencyEnum;

export enum NotificationPermissionStateEnum {
  DEFAULT = 'default',
  GRANTED = 'granted',
  DENIED = 'denied',
}

export type NotificationPermissionState = NotificationPermissionStateEnum | `${NotificationPermissionStateEnum}`;
export const NotificationPermissionState = NotificationPermissionStateEnum;

export enum AuthPromptReasonEnum {
  CREATE = 'create',
  PLUS_ONE = 'plus_one',
  GENERAL = 'general',
}

export type AuthPromptReason = AuthPromptReasonEnum | `${AuthPromptReasonEnum}`;
export const AuthPromptReason = AuthPromptReasonEnum;

export enum PlaceSourceEnum {
  GOOGLE = 'google',
  PHOTON = 'photon',
  CURATED = 'curated',
}

export type PlaceSource = PlaceSourceEnum | `${PlaceSourceEnum}`;
export const PlaceSource = PlaceSourceEnum;

export interface AnonymousAuthor {
  alias: string; // e.g., "Neon Wanderer", "Midnight Reader", "Velvet Stargazer"
  avatarColor: string; // Tailwind color class or hex
  badgeIcon: string; // Lucide icon name or emoji
}

export interface Activity {
  id: number | string;
  userId: number | string; // Stored privately on server, never exposes email/real identity
  title: string;
  description?: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  lat?: number;
  lng?: number;
  city: string;
  region: string;
  country: string;
  scope?: ScopeFilter;
  timeSlot?: TimeSlot | string; // e.g., TimeSlot.SLOT_7_00_PM, "Late Night", or undefined/empty for Anytime
  vibe: ActivityVibe | string;
  plusOnesCount: number;
  hasPlusOned?: boolean; // Evaluated for the current user
  isAuthor?: boolean; // Evaluated for current user
  usedAlias?: boolean; // Whether posted using anonymous alias (true) or display name (false)
  anonymousAuthor: AnonymousAuthor;
  createdAt: string; // ISO string
  date: string; // YYYY-MM-DD
  isExpired?: boolean; // True if concluded past 6:00 AM cutoff
}

export interface User {
  id: number | string;
  email: string;
  displayName?: string; // Unique, changeable display name
  anonymousAlias: string; // Unique, changeable anonymous persona
  useAlias: boolean; // Toggle whether alias is active (true) or display name is used (false)
  isGuest: boolean;
  isEmailVerified?: boolean;
  avatarColor: string;
  city?: string;
  createdAt: string;
  notificationSettings: NotificationPreferences;
}

export interface NotificationPreferences {
  enabled: boolean;
  time: string; // "18:00" (6 PM), "20:00" (8 PM), etc.
  frequency: NotificationFrequency | 'daily' | 'weekends';
  browserPermission: NotificationPermissionState | 'default' | 'granted' | 'denied';
}

export interface SuggestionItem {
  id: string;
  title: string;
  category: ActivityCategory;
  type: SuggestionType | 'place' | 'movie' | 'activity';
  venueOrPlace: string;
  vibe: ActivityVibe | 'chill' | 'social' | 'energetic' | 'romantic' | 'solo';
  description: string;
  badge?: string;
}

export interface CityOption {
  city: string;
  region: string;
  country: string;
  displayName: string;
  lat?: number;
  lng?: number;
  timezone?: string;
  currency?: string;
  currencySymbol?: string;
  peakEveningHour?: string;
  tagline?: string;
}

export enum SupportedCity {
  NEW_YORK = 'New York',
  LONDON = 'London',
  TOKYO = 'Tokyo',
  BERLIN = 'Berlin',
  LOS_ANGELES = 'Los Angeles',
  PARIS = 'Paris',
  AUSTIN = 'Austin',
  SYDNEY = 'Sydney',
  TORONTO = 'Toronto',
  SINGAPORE = 'Singapore',
}

export interface VenueSuggestion {
  id: string;
  name: string;
  category: ActivityCategory;
  city: string;
  address: string;
  neighborhood: string;
  lat: number;
  lng: number;
  vibe: ActivityVibe | 'chill' | 'social' | 'energetic' | 'romantic' | 'solo';
  recommendedPlan: string;
  popularFor: string;
  rating?: number;
}

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  category?: string;
  source?: PlaceSource | 'google' | 'photon' | 'curated';
}

export interface TrendingMetric {
  cityCount: number;
  regionCount: number;
  worldwideCount: number;
  topCategory: ActivityCategory;
  hotVenue: string;
}

const HOME_CATEGORY_VALUES: string[] = [
  HomeCategory.RELAX,
  HomeCategory.COZY,
  HomeCategory.COOKING,
  HomeCategory.CREATIVE,
];

/**
 * Universal helper: Detects whether an activity is an "At Home" idea.
 * Home ideas should never display physical location, city or Google Maps links.
 */
export const isHomeActivity = (act: {
  category?: string;
  venueOrPlace?: string;
  venueAddress?: string;
  city?: string;
  scope?: ScopeFilter | string;
}): boolean => {
  if (act.scope === ScopeFilterEnum.HOME) return true;
  const cat = (act.category || '').toLowerCase();
  if (HOME_CATEGORY_VALUES.some((c) => c.toLowerCase() === cat)) return true;
  const venue = (act.venueOrPlace || '').trim().toLowerCase();
  const address = (act.venueAddress || '').trim().toLowerCase();
  const city = (act.city || '').trim().toLowerCase();
  if (
    city === HomeLocationEnum.HOME.toLowerCase() ||
    city === HomeLocationEnum.DEFAULT.toLowerCase()
  ) {
    return true;
  }
  if (
    venue.includes(HomeLocationEnum.HOME.toLowerCase()) ||
    venue.includes('living room') ||
    venue.includes('kitchen') ||
    venue.includes('reading nook') ||
    venue.includes('bedroom')
  ) {
    return true;
  }
  if (
    address.includes(HomeLocationEnum.HOME.toLowerCase()) ||
    address.includes(HomeLocationEnum.DEFAULT.toLowerCase())
  ) {
    return true;
  }
  return false;
};

/**
 * Universal helper: Resolves the display label for an at-home space or cozy nook.
 * Falls back to HomeLocationEnum.DEFAULT ('At Home') if omitted or generic.
 */
export const getHomeSpaceDisplay = (venueOrPlace?: string | null): string => {
  if (!venueOrPlace) return HomeLocationEnum.DEFAULT;
  const trimmed = venueOrPlace.trim();
  const lower = trimmed.toLowerCase();
  if (
    !lower ||
    lower === HomeLocationEnum.HOME.toLowerCase() ||
    lower === HomeLocationEnum.DEFAULT.toLowerCase()
  ) {
    return HomeLocationEnum.DEFAULT;
  }
  return trimmed;
};

export interface AddModalInitialData {
  title?: string;
  category?: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: { lat: number; lng: number };
  scope?: ScopeFilter;
}

export interface AddActivityPayload {
  title: string;
  description: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  coords?: { lat: number; lng: number };
  timeSlot?: TimeSlot | string;
  vibe?: ActivityVibe | string;
  city?: string;
  region?: string;
  useAlias?: boolean;
}

export enum ModalType {
  ADD_ACTIVITY = 'add_activity',
  CITY_SELECTOR = 'city_selector',
  AUTH = 'auth',
  NOTIFICATION = 'notification',
  VENUE_MAP = 'venue_map',
}

export interface VenueMapPayload {
  venue: string;
  city: string;
  activityTitle?: string;
  category?: ActivityCategory;
  lat?: number;
  lng?: number;
  address?: string;
}

export type ModalPayloadMap = {
  [ModalType.ADD_ACTIVITY]: AddModalInitialData | undefined;
  [ModalType.CITY_SELECTOR]: undefined;
  [ModalType.AUTH]: AuthPromptReason | undefined;
  [ModalType.NOTIFICATION]: undefined;
  [ModalType.VENUE_MAP]: VenueMapPayload;
};

export type ActiveModal =
  | { type: ModalType.ADD_ACTIVITY; payload?: AddModalInitialData }
  | { type: ModalType.CITY_SELECTOR; payload?: undefined }
  | { type: ModalType.AUTH; payload?: AuthPromptReason }
  | { type: ModalType.NOTIFICATION; payload?: undefined }
  | { type: ModalType.VENUE_MAP; payload: VenueMapPayload }
  | null;

