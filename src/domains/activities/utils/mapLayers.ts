import L from 'leaflet';
import { MapCategoryGroup, MapHexCategorySlice, MapHexCell, MapHexSliceCategory, MapPinItem } from '#shared/types';
import {
  buildHexPieWedges,
  escapeHtmlAttr,
  formatCompactCount,
  formatHexSlicePercentages,
  getCategoryMarkerSvg,
  getHexDensityTier,
  getHexPieFillOpacity,
  getMapColorGroup,
  getMapHexSliceLabel,
  GOERS_MINI_SVG,
  PinSpotGroup,
  resolveCategoryColorValue,
  resolveCssColorToken,
  resolveVisibleHexBadgePosition,
  WORLD_WRAP_MAX_ZOOM,
} from './mapRendering';

function resolveCellCategorySlices(cell: MapHexCell): MapHexCategorySlice[] {
  if (cell.categoryMix && cell.categoryMix.length > 0) {
    return cell.categoryMix;
  }
  if (cell.topCategory) {
    return [{ category: cell.topCategory, share: 1 }];
  }
  return [{ category: MapCategoryGroup.MIXED, share: 1 }];
}

function buildHexBadgeIcon(params: {
  useSingleRow: boolean;
  useStacked: boolean;
  tier: string;
  categoryClass: string;
  badgeTitle: string;
  topIconHtml: string;
  plansLabel: string;
  goersLabel: string;
}): L.DivIcon {
  const { useSingleRow, useStacked, tier, categoryClass, badgeTitle, topIconHtml, plansLabel, goersLabel } = params;
  if (useSingleRow) {
    return L.divIcon({
      className: 'tonight-hex-badge-host',
      html: `
        <div class="tonight-hex-badge tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
          ${topIconHtml}
          <span>${plansLabel}</span>
          <span class="tonight-hex-goers">${GOERS_MINI_SVG}<span>${goersLabel}</span></span>
        </div>
      `,
      iconSize: [86, 28],
      iconAnchor: [43, 14],
    });
  }
  if (useStacked) {
    return L.divIcon({
      className: 'tonight-hex-badge-host',
      html: `
        <div class="tonight-hex-badge tonight-hex-badge--stacked tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
          <span class="tonight-hex-primary">${topIconHtml}<span>${plansLabel}</span></span>
          <span class="tonight-hex-goers">${GOERS_MINI_SVG}<span>${goersLabel}</span></span>
        </div>
      `,
      iconSize: [64, 36],
      iconAnchor: [32, 18],
    });
  }
  return L.divIcon({
    className: 'tonight-hex-badge-host',
    html: `
      <div class="tonight-hex-badge tonight-hex-badge--compact tonight-hex-badge--${tier}${categoryClass}" title="${badgeTitle}">
        <span>${plansLabel}</span>
      </div>
    `,
    iconSize: [40, 24],
    iconAnchor: [20, 12],
  });
}

function resolvePinStateModifiers(
  isDoing: boolean,
  isPast: boolean,
  isSelected: boolean,
): { pillModifier: string; pointerModifier: string; zIndexOffset: number } {
  let pillModifier = '';
  let pointerModifier = '';
  if (isDoing) {
    pillModifier = ' tonight-pin-pill--doing';
    pointerModifier = ' tonight-pin-pointer--doing';
  } else if (isPast) {
    pillModifier = ' tonight-pin-pill--past';
    pointerModifier = ' tonight-pin-pointer--past';
  }

  let zIndexOffset = 0;
  if (isSelected) {
    zIndexOffset = 2000;
  } else if (isDoing) {
    zIndexOffset = 100;
  }

  return { pillModifier, pointerModifier, zIndexOffset };
}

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
  const wedgeDividerColor = resolveCssColorToken('var(--color-surface-primary)', rootStyle);
  const resolvedColors = new Map<string, string>();
  const getCategoryColor = (category: MapHexSliceCategory, useDirectFilterShade = false): string => {
    const cacheKey = `${useDirectFilterShade ? 'direct' : 'group'}:${category}`;
    const cached = resolvedColors.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }
    const resolved = resolveCategoryColorValue(category, rootStyle, useDirectFilterShade);
    resolvedColors.set(cacheKey, resolved);
    return resolved;
  };

  cells.forEach((cell) => {
    const tier = getHexDensityTier(cell.density);
    const hasLeader = cell.topCategory !== undefined;
    const leaderColorGroup = cell.topCategory ? getMapColorGroup(cell.topCategory) : MapCategoryGroup.MIXED;
    const categoryClass = ` tonight-map-pin--${leaderColorGroup}`;
    const categorySlices = resolveCellCategorySlices(cell);
    const hasPieWedges = categorySlices.length >= 2;

    // If 2–4 explicitly filtered categories come from the same macro group (e.g. Eat + Drink),
    // step to distinct same-family shades so adjacent pie wedges remain clearly distinguishable.
    const defaultSliceColors = hasPieWedges
      ? categorySlices.map((slice) => getCategoryColor(slice.category, false))
      : [];
    const hasCollidingSliceColors = hasPieWedges && new Set(defaultSliceColors).size < defaultSliceColors.length;

    const topIconHtml = cell.topCategory
      ? `<span class="tonight-hex-icon">${getCategoryMarkerSvg(cell.topCategory)}</span>`
      : '';
    const slicePercentages = formatHexSlicePercentages(categorySlices);
    const categorySummary = categorySlices
      .map((slice, idx) => `${getMapHexSliceLabel(slice.category)} ${slicePercentages[idx]}%`)
      .join(' · ');
    const plansLabel = formatCompactCount(cell.count);
    const goersLabel = formatCompactCount(cell.totalPeople);
    const badgeTitle = escapeHtmlAttr(
      `${cell.count} plans · ${cell.totalPeople} going${categorySummary ? ` · ${categorySummary}` : ''}`,
    );

    const baseCenterPx = map.latLngToContainerPoint([cell.center.lat, cell.center.lng]);
    const baseEdgePx = map.latLngToContainerPoint(cell.polygon[0]);
    const hexPixelRadius = Math.hypot(baseEdgePx.x - baseCenterPx.x, baseEdgePx.y - baseCenterPx.y);
    const hexPixelWidth = hexPixelRadius * Math.sqrt(3);

    const singleRowWidthPx = 22 + (hasLeader ? 18 : 0) + plansLabel.length * 8 + 18 + goersLabel.length * 6.5;
    const stackedWidthPx = Math.max(
      18 + (hasLeader ? 16 : 0) + plansLabel.length * 7.5,
      18 + 14 + goersLabel.length * 6,
    );

    const useSingleRow = singleRowWidthPx <= hexPixelWidth - 6;
    const useStacked = !useSingleRow && hexPixelRadius >= 24 && stackedWidthPx <= hexPixelWidth - 4;

    const badgeIcon = buildHexBadgeIcon({
      useSingleRow,
      useStacked,
      tier,
      categoryClass,
      badgeTitle,
      topIconHtml,
      plansLabel,
      goersLabel,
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
          const wedgeColor = getCategoryColor(wedge.category, hasCollidingSliceColors);
          L.polygon(wedge.polygon, {
            interactive: false,
            stroke: true,
            color: wedgeDividerColor,
            weight: 1,
            opacity: 0.45,
            smoothFactor: 0,
            fillColor: wedgeColor,
            fillOpacity: pieFillOpacity,
          }).addTo(layerGroup);

          if (showWedgeIcons && wedge.share >= 0.14 && wedge.category !== MapCategoryGroup.MIXED) {
            const wedgeColorGroup = getMapColorGroup(wedge.category);
            const wedgeIcon = L.divIcon({
              className: `tonight-hex-wedge-icon-host tonight-map-pin--${wedgeColorGroup}`,
              html: `<div class="tonight-hex-wedge-icon"${hasCollidingSliceColors ? ` style="color: ${wedgeColor};"` : ''}>${getCategoryMarkerSvg(wedge.category)}</div>`,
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
      const uniqueGroups = Array.from(new Set(group.pins.map((p) => getMapColorGroup(p.category)))).slice(0, 3);
      const dotsHtml = uniqueGroups
        .map((groupId) => `<span class="tonight-pin-dot tonight-map-pin--${groupId}"></span>`)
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
    const isDoing = !isPast && Boolean(pin.hasPlusOned);
    const isSelected = selectedPinId === pin.id;
    const pinColorGroup = getMapColorGroup(pin.category);
    const pinIconHtml = `<span class="tonight-hex-icon"${isDoing ? ' style="color: var(--color-app-surface);"' : ''}>${getCategoryMarkerSvg(pin.category)}</span>`;

    const { pillModifier, pointerModifier, zIndexOffset } = resolvePinStateModifiers(isDoing, isPast, isSelected);
    const markerHtml = `
      <div class="tonight-pin-shell">
        <div class="tonight-pin-pill${pillModifier}${isSelected ? ' tonight-pin-pill--selected' : ''}">
          ${pinIconHtml}
          <span>${pin.plusOnesCount}</span>
        </div>
        <div class="tonight-pin-pointer${pointerModifier}"></div>
      </div>
    `;

    const icon = L.divIcon({
      className: `tonight-map-pin tonight-map-pin--${pinColorGroup}${isSelected ? ' tonight-map-pin--selected' : ''}`,
      html: markerHtml,
      iconSize: [52, 34],
      iconAnchor: [26, 34],
    });

    for (const lngOffset of worldOffsets) {
      const marker = L.marker([pin.lat, pin.lng + lngOffset], {
        icon,
        zIndexOffset,
      }).addTo(layerGroup);

      registerSpotMarker(group.spotKey, marker);

      marker.on('mouseover', () => onHoverSpot(group.spotKey));
      marker.on('mouseout', () => onLeaveSpot(group.spotKey));
      marker.on('click', () => onSelectPin(pin, group.spotKey));
    }
  });
}
