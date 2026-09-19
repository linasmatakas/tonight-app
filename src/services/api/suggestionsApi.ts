import { api } from '../apiClient';
import { GenerateAiSuggestionsPayload, GenerateAiSuggestionsResponse } from '../../types';

export const suggestionsApi = {
  generateAiSuggestions: (payload: GenerateAiSuggestionsPayload) =>
    api.post<GenerateAiSuggestionsResponse>('/api/suggestions/generate', payload),
};
