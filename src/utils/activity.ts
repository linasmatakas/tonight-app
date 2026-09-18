/**
 * Universal helper: Resolves the display label for an at-home space or cozy nook.
 * Displays whatever custom space the user entered, falling back to 'At Home' only if omitted or empty.
 */
export const getHomeSpaceDisplay = (venueOrPlace?: string): string => {
  const trimmed = venueOrPlace?.trim();
  return trimmed || 'At Home';
};

