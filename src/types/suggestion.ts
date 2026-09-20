import { ActivityCategory, ActivityVibe, ScopeFilter } from './category';

export enum SuggestionType {
  PLACE = 'place',
  MOVIE = 'movie',
  ACTIVITY = 'activity',
}

export enum PlaceSource {
  GOOGLE = 'google',
  PHOTON = 'photon',
  CURATED = 'curated',
}

export interface SuggestionItem {
  id: string;
  title: string;
  category: ActivityCategory;
  type: SuggestionType | `${SuggestionType}`;
  venueOrPlace: string;
  vibe: ActivityVibe | `${ActivityVibe}`;
  description: string;
  badge?: string;
  scope?: ScopeFilter;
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
  vibe: ActivityVibe | `${ActivityVibe}`;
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
  source?: PlaceSource;
}

export interface TrendingMetric {
  cityCount: number;
  regionCount: number;
  worldwideCount: number;
  topCategory: ActivityCategory;
  hotVenue: string;
}

export interface GenerateAiSuggestionsPayload {
  category?: ActivityCategory | string;
  city?: string;
  scope?: ScopeFilter;
  vibe?: ActivityVibe;
}

export interface GenerateAiSuggestionsResponse {
  suggestions: SuggestionItem[];
}
