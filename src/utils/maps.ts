import L from 'leaflet';
import DOMPurify from 'dompurify';
import { VenueMarkerOptions } from '../types';

export const getGoogleMapsUrl = (venue: string, city?: string): string => {
  const query = venue && city ? `${venue}, ${city}` : venue || city || '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

export const OSM_TILE_LAYER_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const OSM_TILE_LAYER_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

export const addStandardTileLayer = (map: L.Map): L.TileLayer => {
  return L.tileLayer(OSM_TILE_LAYER_URL, {
    maxZoom: 19,
    attribution: OSM_TILE_LAYER_ATTRIBUTION,
  }).addTo(map);
};

export const createNocturnalMap = (
  container: HTMLElement,
  options?: L.MapOptions
): L.Map => {
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: true,
    scrollWheelZoom: false,
    ...options,
  });

  addStandardTileLayer(map);
  L.control.zoom({ position: 'topright' }).addTo(map);

  return map;
};

/**
 * Safely escapes raw string text into HTML entities to prevent DOM XSS injection.
 */
export const escapeHtml = (str: string): string => {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export const createVenuePinIcon = (): L.DivIcon => {
  return L.divIcon({
    className: 'custom-venue-pin',
    html: `
      <div class="custom-venue-pin-wrapper">
        <div class="custom-venue-pin-badge">📍</div>
        <div class="custom-venue-pin-pointer"></div>
      </div>
    `.trim(),
    iconSize: [32, 38],
    iconAnchor: [16, 38],
    popupAnchor: [0, -38],
  });
};

export const createVenuePopupHtml = (title: string, subtitle?: string): string => {
  const safeTitle = escapeHtml(title.trim());
  const safeSubtitle = subtitle ? escapeHtml(subtitle.trim()) : undefined;

  const rawHtml = `
    <div class="custom-venue-popup-card">
      <strong class="custom-venue-popup-title">${safeTitle}</strong>
      ${safeSubtitle ? `<span class="custom-venue-popup-subtitle">${safeSubtitle}</span>` : ''}
    </div>
  `.trim();

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: ['div', 'strong', 'span', 'p', 'b', 'i', 'em'],
    ALLOWED_ATTR: ['class'],
  });
};

export const createOrUpdateVenueMarker = (
  map: L.Map,
  existingMarker: L.Marker | undefined,
  options: VenueMarkerOptions
): L.Marker => {
  if (existingMarker) {
    existingMarker.remove();
  }

  const customIcon = createVenuePinIcon();
  const newMarker = L.marker([options.lat, options.lng], { icon: customIcon }).addTo(map);

  newMarker.bindPopup(createVenuePopupHtml(options.title, options.subtitle));

  return newMarker;
};
