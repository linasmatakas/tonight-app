import { api } from '../apiClient';
import { SuggestionItem, GenerateAiSuggestionsPayload } from '../../types';

export const suggestionsApi = {
  generateAiSuggestions: (payload: GenerateAiSuggestionsPayload) =>
    api.post<{ suggestions: SuggestionItem[] }>('/api/suggestions/generate', payload),
};
