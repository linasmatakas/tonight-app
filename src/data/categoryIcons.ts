import {
  ChefHat,
  Film,
  Gamepad2,
  Headphones,
  Home,
  Music,
  Palette,
  Sofa,
  Sparkles,
  Trees,
  Utensils,
  Wine,
} from 'lucide-react';
import { CategoryIconName } from '#shared/types';

export type CategoryLucideIcon = typeof Sparkles;

const CATEGORY_ICON_MAP: Record<CategoryIconName, CategoryLucideIcon> = {
  [CategoryIconName.UTENSILS]: Utensils,
  [CategoryIconName.WINE]: Wine,
  [CategoryIconName.MUSIC]: Music,
  [CategoryIconName.FILM]: Film,
  [CategoryIconName.SPARKLES]: Sparkles,
  [CategoryIconName.TREES]: Trees,
  [CategoryIconName.PALETTE]: Palette,
  [CategoryIconName.GAMEPAD]: Gamepad2,
  [CategoryIconName.HOME]: Home,
  [CategoryIconName.HEADPHONES]: Headphones,
  [CategoryIconName.SOFA]: Sofa,
  [CategoryIconName.CHEF_HAT]: ChefHat,
};

/**
 * Resolves a typed `CategoryIconName` to its Lucide vector icon component.
 */
export function getCategoryIcon(iconName: CategoryIconName): CategoryLucideIcon {
  return CATEGORY_ICON_MAP[iconName] ?? Sparkles;
}
