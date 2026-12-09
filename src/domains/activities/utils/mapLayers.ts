import L from 'leaflet';
import { getCategoryMeta } from '#shared/data/categories';
import { HEX_MORE_CATEGORY, MapHexCategorySlice, MapHexCell, MapHexSliceCategory, MapPinItem } from '#shared/types';
import {
  buildHexPieWedges,
  formatCompactCount,
  getCategoryMarkerSvg,
  getHexDensityTier,
  getHexPieFillOpacity,
  GOERS_MINI_SVG,
  PinSpotGroup,
  resolveCategoryColorValue,
  resolveVisibleHexBadgePosition,
  WORLD_WRAP_MAX_ZOOM,
} from './mapRendering';

export interface RenderHexGridLayerParams {
  map: L.Map;
  layerGroup: L.LayerGroup;
  cells: readonly MapHexCell[];
  onSelectHex: (cell: MapHexCell) => void;
}

/**
 * Renders neon hex cluster polygons, proportional radial category pie wedges,
 * watermark wedge icons, and width-adaptive hex badges into `layerGroup`.
 */
export function renderHexGridLayer({ map, layerGroup, cells, onSelectHex }: RenderHexGridLayerParams): void {
  const worldOffsets = map.getZoom() < WORLD_WRAP_MAX_ZOOM ? [-360, 0, 360] : [0];
  const rootStyle = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : undefined;
  const resolvedColors = new Map<MapHexSliceCategory, string>();
  const getCategoryColor = (category: MapHexSliceCategory): string => {
    const cached = resolvedColors.get(category);
    if (cached !== undefined) {
      return cached;
    }
    const resolved = resolveCategoryColorValue(category, rootStyle);
    resolvedColors.set(category, resolved);
    return resolved;
  };

  cells.forEach((cell) => {
    const tier = getHexDensityTier(cell.density);
    const categoryClass = cell.topCategory ? ` tonight-map-pin--${cell.topCategory}` : '';
    const categorySlices: MapHexCategorySlice[] =
      cell.categoryMix && cell.categoryMix.length > 0
        ? cell.categoryMix
        : cell.topCategory
          ? [{ category: cell.topCategory, share: 1 }]
          : [];
    const hasPieWedges = categorySlices.length >= 2;
    const topIconHtml = cell.topCategory
      ? `<span class="tonight-hex-icon">${getCategoryMarkerSvg(cell.topCategory)}</span>`
      : '';
    const categorySummary = categorySlices
      .map((slice) => {
        const label =
          slice.category === HEX_MORE_CATEGORY ? 'More' : getCategoryMeta(slice.category).name.split(' ')[0];
        return `${label} ${Math.round(slice.share * 100)}%`;
      })
      .join(', ');
    const plansLabel = formatCompactCount(cell.count);
    const goersLabel = formatCompactCount(cell.totalPeople);
    const badgeTitle = `${cell.count} plans · ${cell.totalPeople} going${categorySummary ? ` · ${categorySummary}` : ''}`;

    const baseCenterPx = map.latLngToContainerPoint([cell.center.lat, cell.center.lng]);
    const baseEdgePx = map.latLngToContainerPoint(cell.polygon[0]);
    const hexPixelRadius = Math.hypot(baseEdgePx.x - baseCenterPx.x, baseEdgePx.y - baseCenterPx.y);
    const hexPixelWidth = hexPixelRadius * Math.sqrt(3);

    const singleRowWidthPx = 22 + (cell.topCategory ? 18 : 0) + plansLabel.length * 8 + 18 + goersLabel.length * 6.5;
    const stackedWidthPx = Math.max(
      18 + (cell.topCategory ? 16 : 0) + plansLabel.length * 7.5,
      18 + 14 + goersLabel.length * 6,
    );

    const useSingleRow = singleRowWidthPx <= hexPixelWidth - 6;
    const useStacked = !useSingleRow && hexPixelRadius >= 24 && stackedWidthPx <= hexPixelWidth - 4;

    const badgeHtml = useSingleRow
      ? `
        <div class="tonight-hex-badge tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
          ${topIconHtml}
          <span>${plansLabel}</span>
          <span class="tonight-hex-goers">${GOERS_MINI_SVG}<span>${goersLabel}</span></span>
        </div>
      `
      : useStacked
        ? `
          <div class="tonight-hex-badge tonight-hex-badge--stacked tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
            <span class="tonight-hex-primary">${topIconHtml}<span>${plansLabel}</span></span>
            <span class="tonight-hex-goers">${GOERS_MINI_SVG}<span>${goersLabel}</span></span>
          </div>
        `
        : `
          <div class="tonight-hex-badge tonight-hex-badge--compact tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
            <span>${plansLabel}</span>
          </div>
        `;

    const badgeIcon = L.divIcon({
      className: 'tonight-hex-badge-host',
      html: badgeHtml,
      iconSize: useStacked ? [64, 36] : useSingleRow ? [86, 28] : [40, 24],
      iconAnchor: useStacked ? [32, 18] : useSingleRow ? [43, 14] : [20, 12],
    });

    for (const lngOffset of worldOffsets) {
      const shiftedPolygon: [number, number][] =
        lngOffset === 0 ? cell.polygon : cell.polygon.map(([lat, lng]) => [lat, lng + lngOffset]);
      const shiftedCenter: [number, number] = [cell.center.lat, cell.center.lng + lngOffset];

      if (hasPieWedges) {
        const pieFillOpacity = getHexPieFillOpacity(tier);
        const wedges = buildHexPieWedges(shiftedCenter, shiftedPolygon, categorySlices);
        const showWedgeIcons = hexPixelRadius >= 42;

        for (const wedge of wedges) {
          L.polygon(wedge.polygon, {
            interactive: false,
            stroke: false,
            smoothFactor: 0,
            fillColor: getCategoryColor(wedge.category),
            fillOpacity: pieFillOpacity,
          }).addTo(layerGroup);

          if (showWedgeIcons && wedge.share >= 0.11 && wedge.category !== HEX_MORE_CATEGORY) {
            const wedgeIcon = L.divIcon({
              className: `tonight-hex-wedge-icon-host tonight-map-pin--${wedge.category}`,
              html: `<div class="tonight-hex-wedge-icon">${getCategoryMarkerSvg(wedge.category)}</div>`,
              iconSize: [18, 18],
              iconAnchor: [9, 9],
            });
            L.marker(wedge.iconPoint, {
              icon: wedgeIcon,
              interactive: false,
              zIndexOffset: -50,
            }).addTo(layerGroup);
          }
        }
      }

      const polygon = L.polygon(shiftedPolygon, {
        smoothFactor: 0,
        className: `tonight-hex-polygon tonight-hex-polygon--${tier}${categoryClass}${hasPieWedges ? ' tonight-hex-polygon--pie' : ''}`,
      }).addTo(layerGroup);

      polygon.on('click', () => {
        onSelectHex(cell);
      });

      const badgePosition = resolveVisibleHexBadgePosition(map, shiftedCenter, shiftedPolygon);
      if (badgePosition) {
        const badgeMarker = L.marker(badgePosition, {
          icon: badgeIcon,
          zIndexOffset: Math.round(cell.density * 100),
        }).addTo(layerGroup);

        badgeMarker.on('click', () => {
          onSelectHex(cell);
        });
      }
    }
  });
}

export interface RenderPinMarkersLayerParams {
  map: L.Map;
  layerGroup: L.LayerGroup;
  pinSpotGroups: readonly PinSpotGroup[];
  markersBySpot: Map<string, L.Marker[]>;
  selectedPinId?: number;
  isListOpen: boolean;
  listSpotKey?: string;
  onHoverSpot: (spotKey: string) => void;
  onLeaveSpot: (spotKey: string) => void;
  onSelectStack: (group: PinSpotGroup, lngOffset: number) => void;
  onSelectPin: (pin: MapPinItem, spotKey: string) => void;
}

/**
 * Renders co-located pin stacks and individual category-colored map pins into `layerGroup`,
 * registering markers in `markersBySpot` for bidirectional hover highlighting.
 */
export function renderPinMarkersLayer({
  map,
  layerGroup,
  pinSpotGroups,
  markersBySpot,
  selectedPinId,
  isListOpen,
  listSpotKey,
  onHoverSpot,
  onLeaveSpot,
  onSelectStack,
  onSelectPin,
}: RenderPinMarkersLayerParams): void {
  const worldOffsets = map.getZoom() < WORLD_WRAP_MAX_ZOOM ? [-360, 0, 360] : [0];

  const registerSpotMarker = (spotKey: string, marker: L.Marker) => {
    const existing = markersBySpot.get(spotKey);
    if (existing) {
      existing.push(marker);
    } else {
      markersBySpot.set(spotKey, [marker]);
    }
  };

  pinSpotGroups.forEach((group) => {
    if (group.pins.length > 1) {
      const uniqueCategories = Array.from(new Set(group.pins.map((p) => p.category))).slice(0, 3);
      const dotsHtml = uniqueCategories
        .map((cat) => `<span class="tonight-pin-dot tonight-map-pin--${cat}"></span>`)
        .join('');
      const isStackOpen = isListOpen && listSpotKey === group.spotKey;
      const isStackPast = group.pins.every((pin) => Boolean(pin.isExpired));

      const stackHtml = `
        <div class="tonight-pin-shell">
          <div class="tonight-pin-pill tonight-pin-pill--stack${isStackPast ? ' tonight-pin-pill--past' : ''}${isStackOpen ? ' tonight-pin-pill--selected' : ''}">
            <span class="inline-flex items-center gap-0.5">${dotsHtml}</span>
            <span>×${group.pins.length}</span>
          </div>
          <div class="tonight-pin-pointer tonight-pin-pointer--stack${isStackPast ? ' tonight-pin-pointer--past' : ''}"></div>
        </div>
      `;

      const stackIcon = L.divIcon({
        className: `tonight-map-pin${isStackOpen ? ' tonight-map-pin--selected' : ''}`,
        html: stackHtml,
        iconSize: [68, 34],
        iconAnchor: [34, 34],
      });

      for (const lngOffset of worldOffsets) {
        const stackMarker = L.marker([group.lat, group.lng + lngOffset], {
          icon: stackIcon,
          zIndexOffset: isStackOpen ? 2000 : 120,
        }).addTo(layerGroup);

        registerSpotMarker(group.spotKey, stackMarker);

        stackMarker.on('mouseover', () => onHoverSpot(group.spotKey));
        stackMarker.on('mouseout', () => onLeaveSpot(group.spotKey));
        stackMarker.on('click', () => onSelectStack(group, lngOffset));
      }
      return;
    }

    const pin = group.pins[0];
    const isPast = Boolean(pin.isExpired);
    const isDoing = !isPast && pin.hasPlusOned;
    const isSelected = selectedPinId === pin.id;
    const pinIconHtml = `<span class="tonight-hex-icon"${isDoing ? ' style="color: var(--color-app-surface);"' : ''}>${getCategoryMarkerSvg(pin.category)}</span>`;

    const markerHtml = `
      <div class="tonight-pin-shell">
        <div class="tonight-pin-pill${isDoing ? ' tonight-pin-pill--doing' : isPast ? ' tonight-pin-pill--past' : ''}${isSelected ? ' tonight-pin-pill--selected' : ''}">
          ${pinIconHtml}
          <span>${pin.plusOnesCount}</span>
        </div>
        <div class="tonight-pin-pointer${isDoing ? ' tonight-pin-pointer--doing' : isPast ? ' tonight-pin-pointer--past' : ''}"></div>
      </div>
    `;

    const icon = L.divIcon({
      className: `tonight-map-pin tonight-map-pin--${pin.category}${isSelected ? ' tonight-map-pin--selected' : ''}`,
      html: markerHtml,
      iconSize: [52, 34],
      iconAnchor: [26, 34],
    });

    for (const lngOffset of worldOffsets) {
      const marker = L.marker([pin.lat, pin.lng + lngOffset], {
        icon,
        zIndexOffset: isSelected ? 2000 : isDoing ? 100 : 0,
      }).addTo(layerGroup);

      registerSpotMarker(group.spotKey, marker);

      marker.on('mouseover', () => onHoverSpot(group.spotKey));
      marker.on('mouseout', () => onLeaveSpot(group.spotKey));
      marker.on('click', () => onSelectPin(pin, group.spotKey));
    }
  });
}
