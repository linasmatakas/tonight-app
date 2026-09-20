import { api } from '../apiClient';
import { GenerateAiSuggestionsPayload, GenerateAiSuggestionsResponse } from '../../types';
import { generateAiSuggestionsResponseSchema } from '../../schemas/validation';

export const suggestionsApi = {
  generateAiSuggestions: (
    payload: GenerateAiSuggestionsPayload,
    cancelGroup?: string
  ) =>
    api.post<GenerateAiSuggestionsResponse>('/api/suggestions/generate', payload, {
      cancelGroup,
      schema: generateAiSuggestionsResponseSchema,
    }),
};
