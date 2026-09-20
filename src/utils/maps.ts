import L from 'leaflet';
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

  // Safely construct popup DOM nodes to eliminate reflected XSS risks
  if (typeof document !== 'undefined') {
    const container = document.createElement('div');
    container.style.padding = '6px 10px';
    container.style.fontSize = '12px';
    container.style.fontFamily = 'sans-serif';
    container.style.minWidth = '140px';

    const titleEl = document.createElement('strong');
    titleEl.style.color = '#f4f4f5';
    titleEl.style.display = 'block';
    titleEl.textContent = options.title;
    container.appendChild(titleEl);

    if (options.subtitle) {
      const subtitleEl = document.createElement('span');
      subtitleEl.style.color = '#a1a1aa';
      subtitleEl.style.fontSize = '11px';
      subtitleEl.textContent = options.subtitle;
      container.appendChild(subtitleEl);
    }

    newMarker.bindPopup(container);
  }

  return newMarker;
};
