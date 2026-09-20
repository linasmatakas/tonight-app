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

export const createVenuePinIcon = (): L.DivIcon => {
  return L.divIcon({
    className: 'custom-venue-pin',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="w-8 h-8 bg-violet-600 rounded-full border-2 border-white shadow-xl flex items-center justify-center text-white text-xs font-bold animate-bounce">
          📍
        </div>
        <div class="absolute -bottom-1 w-2 h-2 bg-violet-400 rotate-45"></div>
      </div>
    `,
    iconSize: [32, 38],
    iconAnchor: [16, 38],
    popupAnchor: [0, -38],
  });
};

export const createVenuePopupHtml = (title: string, subtitle?: string): string => {
  const rawHtml = `
    <div class="px-2.5 py-1.5 min-w-[140px] font-sans text-xs">
      <strong class="block text-zinc-100 font-semibold leading-tight">${title}</strong>
      ${subtitle ? `<span class="mt-0.5 block text-zinc-400 text-[11px] leading-normal">${subtitle}</span>` : ''}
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
