import { ActivityCategory, ActivityVibe, ScopeFilter } from './category';

export enum SuggestionType {
  PLACE = 'place',
  MOVIE = 'movie',
  ACTIVITY = 'activity',
}

export enum PlaceSource {
  GOOGLE = 'google',
  PHOTON = 'photon',
}

export interface SuggestionItem {
  id: string;
  title: string;
  category: ActivityCategory;
  type: SuggestionType;
  venueOrPlace: string;
  vibe: ActivityVibe;
  description: string;
  badge?: string;
  scope?: ScopeFilter;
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

export interface GenerateAiSuggestionsPayload {
  category?: ActivityCategory;
  city?: string;
  scope?: ScopeFilter;
  vibe?: ActivityVibe;
}

export interface GenerateAiSuggestionsResponse {
  suggestions: SuggestionItem[];
  source?: string;
}
