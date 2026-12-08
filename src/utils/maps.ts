import L from 'leaflet';
import DOMPurify from 'dompurify';
import { VenueMarkerOptions } from '#shared/types';

export const getGoogleMapsUrl = (venue: string, city?: string): string => {
  const query = venue && city ? `${venue}, ${city}` : venue || city || '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

export const OSM_TILE_LAYER_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const OSM_TILE_LAYER_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const VERTICAL_WORLD_BOUNDS: L.LatLngBoundsExpression = [
  [-85, -Infinity],
  [85, Infinity],
];

export const addStandardTileLayer = (map: L.Map): L.TileLayer => {
  return L.tileLayer(OSM_TILE_LAYER_URL, {
    maxZoom: 19,
    attribution: OSM_TILE_LAYER_ATTRIBUTION,
  }).addTo(map);
};

export const createNocturnalMap = (container: HTMLElement, options?: L.MapOptions): L.Map => {
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: true,
    scrollWheelZoom: false,
    zoomSnap: 0.1,
    zoomDelta: 1,
    minZoom: 1.5,
    worldCopyJump: true,
    maxBounds: VERTICAL_WORLD_BOUNDS,
    maxBoundsViscosity: 0.9,
    ...options,
  });

  addStandardTileLayer(map);
  L.control.zoom({ position: 'topright' }).addTo(map);

  return map;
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
  const cleanTitle = title.trim();
  const cleanSubtitle = subtitle?.trim();

  const rawHtml = `
    <div class="custom-venue-popup-card">
      <strong class="custom-venue-popup-title">${cleanTitle}</strong>
      ${cleanSubtitle ? `<span class="custom-venue-popup-subtitle">${cleanSubtitle}</span>` : ''}
    </div>
  `.trim();

  if (typeof window === 'undefined') {
    return '';
  }

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: ['div', 'strong', 'span', 'p', 'b', 'i', 'em'],
    ALLOWED_ATTR: ['class'],
  });
};

export const createOrUpdateVenueMarker = (
  map: L.Map,
  existingMarker: L.Marker | undefined,
  options: VenueMarkerOptions,
): L.Marker => {
  if (existingMarker) {
    existingMarker.remove();
  }

  const customIcon = createVenuePinIcon();
  const newMarker = L.marker([options.lat, options.lng], {
    icon: customIcon,
    draggable: Boolean(options.draggable),
  }).addTo(map);

  newMarker.bindPopup(createVenuePopupHtml(options.title, options.subtitle));

  return newMarker;
};
