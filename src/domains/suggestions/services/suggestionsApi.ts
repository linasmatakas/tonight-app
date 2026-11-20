import { api } from '#shared/services/apiClient';
import { suggestionsContracts } from '#shared/schemas/suggestions';
import { GenerateAiSuggestionsPayload } from '#shared/types';

export const suggestionsApi = {
  generateAiSuggestions: (
    payload: GenerateAiSuggestionsPayload,
    cancelGroup?: string
  ) =>
    api.call(suggestionsContracts.generateAiSuggestions, {
      body: payload,
      cancelGroup,
    }),
};
