import { describe, expect, it } from 'vitest';
import { CityCategory, MapCategoryGroup } from '#shared/types';
import {
  formatHexSlicePercentages,
  getMapColorGroup,
  getMapHexSliceLabel,
  resolveCategoryColorValue,
} from './mapRendering';

describe('mapRendering', () => {
  it('derives map color groups and CSS tokens from the shared category catalog', () => {
    expect(getMapColorGroup(CityCategory.EAT)).toBe(MapCategoryGroup.FOOD_DRINK);
    expect(getMapColorGroup(CityCategory.DRINK)).toBe(MapCategoryGroup.FOOD_DRINK);
    expect(getMapColorGroup(CityCategory.DANCE)).toBe(MapCategoryGroup.PARTY_SOCIAL);
    expect(getMapColorGroup(CityCategory.LAUGH)).toBe(MapCategoryGroup.SHOWS_STAGE);
    expect(getMapColorGroup(CityCategory.SHOP)).toBe(MapCategoryGroup.PLAY_BROWSE);
    expect(getMapColorGroup(CityCategory.SWEAT)).toBe(MapCategoryGroup.OUTDOORS_ACTIVE);
    expect(getMapColorGroup(CityCategory.OTHER)).toBe(MapCategoryGroup.MIXED);
    expect(getMapColorGroup(MapCategoryGroup.SHOWS_STAGE)).toBe(MapCategoryGroup.SHOWS_STAGE);

    expect(resolveCategoryColorValue(CityCategory.EAT)).toBe(resolveCategoryColorValue(CityCategory.DRINK));
    expect(resolveCategoryColorValue(CityCategory.EAT, undefined, true)).not.toBe(
      resolveCategoryColorValue(CityCategory.DRINK, undefined, true),
    );
  });

  it('formats slice labels and rounds tooltip percentages to 100%', () => {
    expect(getMapHexSliceLabel(MapCategoryGroup.FOOD_DRINK)).toBe('Food & Drink');
    expect(getMapHexSliceLabel(MapCategoryGroup.MIXED)).toBe('Mixed');
    expect(getMapHexSliceLabel(CityCategory.EAT)).toBe('Eat');

    const pcts = formatHexSlicePercentages([
      { category: MapCategoryGroup.FOOD_DRINK, share: 0.333 },
      { category: MapCategoryGroup.SHOWS_STAGE, share: 0.333 },
      { category: MapCategoryGroup.OUTDOORS_ACTIVE, share: 0.333 },
    ]);
    expect(pcts.reduce((sum, n) => sum + n, 0)).toBe(100);
    expect(pcts).toEqual([34, 33, 33]);
  });
});
