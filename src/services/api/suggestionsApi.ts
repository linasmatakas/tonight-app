import { api } from '../apiClient';
import { SuggestionItem, ScopeFilter, ActivityVibe, ActivityCategory } from '../../types';

export interface GenerateAiSuggestionsPayload {
  category?: ActivityCategory | string;
  city?: string;
  scope?: ScopeFilter;
  vibe?: ActivityVibe;
}

export const suggestionsApi = {
  generateAiSuggestions: (payload: GenerateAiSuggestionsPayload) =>
    api.post<{ suggestions: SuggestionItem[] }>('/api/suggestions/generate', payload),
};
