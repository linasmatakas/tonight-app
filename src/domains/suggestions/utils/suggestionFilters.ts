import { Activity, SuggestionItem } from '#shared/types';

export enum DecisiveMood {
  ALL = 'all',
  COZY = 'cozy',
  FOOD_DRINK = 'food_drink',
  CINEMA_SHOWS = 'cinema_shows',
  NIGHTLIFE = 'nightlife',
}

export function filterSuggestionsByMood(
  items: readonly SuggestionItem[],
  mood: DecisiveMood
): SuggestionItem[] {
  if (mood === DecisiveMood.ALL) {
    return [...items];
  }

  return items.filter((item) => {
    const cat = (item.category || '').toLowerCase();
    const vibe = (item.vibe || '').toLowerCase();
    const type = (item.type || '').toLowerCase();

    switch (mood) {
      case DecisiveMood.COZY:
        return (
          vibe.includes('cozy') ||
          vibe.includes('chill') ||
          cat.includes('relax') ||
          cat.includes('cozy') ||
          cat.includes('creative') ||
          type.includes('movie')
        );
      case DecisiveMood.FOOD_DRINK:
        return (
          cat.includes('dining') ||
          cat.includes('cooking') ||
          cat.includes('drinks') ||
          cat.includes('food')
        );
      case DecisiveMood.CINEMA_SHOWS:
        return (
          type.includes('movie') ||
          cat.includes('movie') ||
          cat.includes('music') ||
          cat.includes('art') ||
          cat.includes('cinema')
        );
      case DecisiveMood.NIGHTLIFE:
        return (
          vibe.includes('social') ||
          vibe.includes('party') ||
          vibe.includes('high-energy') ||
          cat.includes('party') ||
          cat.includes('nightlife') ||
          cat.includes('drinks')
        );
      default:
        return true;
    }
  });
}

export function isSuggestionInPlans(
  item: SuggestionItem,
  myTonightActivities: readonly Activity[]
): boolean {
  const normalizedTitle = item.title.toLowerCase().trim();
  return myTonightActivities.some(
    (a) => a.title.toLowerCase().trim() === normalizedTitle
  );
}
