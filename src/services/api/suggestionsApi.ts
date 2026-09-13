import { api } from '../apiClient';
import { SuggestionItem } from '../../types';

export const suggestionsApi = {
  generateAiSuggestions: (payload: { category: string; city: string; scope: string; vibe: string }) =>
    api.post<{ suggestions: SuggestionItem[] }>('/api/suggestions/generate', payload),
};
