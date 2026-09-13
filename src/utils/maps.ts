export const getGoogleMapsUrl = (venue: string, city?: string): string => {
  const query = venue && city ? `${venue}, ${city}` : venue || city || '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};
