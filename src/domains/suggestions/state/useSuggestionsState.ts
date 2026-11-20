import { useState, useMemo, useCallback } from 'react';
import {
  ActivityVibe,
  CityCategory,
  HomeCategory,
  ScopeFilter,
  SuggestionItem,
} from '#shared/types';
import { getSuggestionsForScope } from '#shared/data/categories';
import { suggestionsApi } from '../services/suggestionsApi';
import {
  DecisiveMood,
  filterSuggestionsByMood,
} from '../utils/suggestionFilters';

export type GenerateAiOutcome = 'ai' | 'fallback';

export function useSuggestionsState(initialScope: ScopeFilter, city: string) {
  const [modalScope, setModalScope] = useState<ScopeFilter>(initialScope);
  const [selectedMood, setSelectedMood] = useState<DecisiveMood>(
    DecisiveMood.ALL
  );
  const [aiSuggestions, setAiSuggestions] = useState<SuggestionItem[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [hasAiRun, setHasAiRun] = useState<boolean>(false);
  const [highlightedId, setHighlightedId] = useState<string>();

  const curatedPool = useMemo(
    () => getSuggestionsForScope(modalScope),
    [modalScope]
  );

  const filteredSuggestions = useMemo(() => {
    const rawList =
      hasAiRun && aiSuggestions.length > 0 ? aiSuggestions : curatedPool;
    return filterSuggestionsByMood(rawList, selectedMood);
  }, [hasAiRun, aiSuggestions, curatedPool, selectedMood]);

  const generateAi = useCallback(async (): Promise<GenerateAiOutcome> => {
    setIsAiLoading(true);
    setHighlightedId(undefined);
    try {
      const res = await suggestionsApi.generateAiSuggestions({
        category:
          selectedMood === DecisiveMood.COZY
            ? HomeCategory.COZY
            : CityCategory.MOVIES,
        city,
        scope: modalScope,
        vibe:
          selectedMood === DecisiveMood.NIGHTLIFE
            ? ActivityVibe.ENERGETIC
            : ActivityVibe.CHILL,
      });

      if (res.ok && res.data.suggestions && res.data.suggestions.length > 0) {
        setAiSuggestions(res.data.suggestions);
        setHasAiRun(true);
        return 'ai';
      }

      setAiSuggestions(curatedPool);
      setHasAiRun(true);
      return 'fallback';
    } catch {
      setAiSuggestions(curatedPool);
      setHasAiRun(true);
      return 'fallback';
    } finally {
      setIsAiLoading(false);
    }
  }, [selectedMood, city, modalScope, curatedPool]);

  const pickRandomSuggestion = useCallback((): SuggestionItem | undefined => {
    if (filteredSuggestions.length === 0) {
      return undefined;
    }
    const randomIndex = Math.floor(Math.random() * filteredSuggestions.length);
    const chosen = filteredSuggestions[randomIndex];
    setHighlightedId(chosen.id);
    return chosen;
  }, [filteredSuggestions]);

  const changeScope = useCallback((newScope: ScopeFilter) => {
    setModalScope(newScope);
    setHasAiRun(false);
    setHighlightedId(undefined);
  }, []);

  const selectMood = useCallback((moodId: DecisiveMood) => {
    setSelectedMood(moodId);
    setHighlightedId(undefined);
  }, []);

  const resetAi = useCallback(() => {
    setHasAiRun(false);
    setAiSuggestions([]);
    setHighlightedId(undefined);
  }, []);

  const viewAllMoves = useCallback(() => {
    setSelectedMood(DecisiveMood.ALL);
  }, []);

  return {
    modalScope,
    selectedMood,
    filteredSuggestions,
    isAiLoading,
    hasAiRun,
    highlightedId,
    generateAi,
    pickRandomSuggestion,
    changeScope,
    selectMood,
    resetAi,
    viewAllMoves,
  };
}
