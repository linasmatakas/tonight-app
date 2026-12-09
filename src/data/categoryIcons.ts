import {
  BookOpen,
  ChefHat,
  Compass,
  Disc3,
  Dumbbell,
  Film,
  Footprints,
  Gamepad2,
  GraduationCap,
  Headphones,
  Laugh,
  MessageCircle,
  Mic,
  Moon,
  Music,
  Palette,
  PenLine,
  RefreshCw,
  ShoppingBag,
  Sofa,
  Sparkles,
  Users,
  Utensils,
  Wine,
} from 'lucide-react';
import { CategoryIconName } from '#shared/types';

export type CategoryLucideIcon = typeof Sparkles;

const CATEGORY_ICON_MAP: Record<CategoryIconName, CategoryLucideIcon> = {
  [CategoryIconName.UTENSILS]: Utensils,
  [CategoryIconName.WINE]: Wine,
  [CategoryIconName.DISC]: Disc3,
  [CategoryIconName.MUSIC]: Music,
  [CategoryIconName.FILM]: Film,
  [CategoryIconName.FOOTPRINTS]: Footprints,
  [CategoryIconName.GAMEPAD]: Gamepad2,
  [CategoryIconName.PALETTE]: Palette,
  [CategoryIconName.USERS]: Users,
  [CategoryIconName.COMPASS]: Compass,
  [CategoryIconName.DUMBBELL]: Dumbbell,
  [CategoryIconName.LAUGH]: Laugh,
  [CategoryIconName.SHOPPING_BAG]: ShoppingBag,
  [CategoryIconName.MIC]: Mic,
  [CategoryIconName.GRADUATION_CAP]: GraduationCap,
  [CategoryIconName.SPARKLES]: Sparkles,
  [CategoryIconName.CHEF_HAT]: ChefHat,
  [CategoryIconName.HEADPHONES]: Headphones,
  [CategoryIconName.BOOK_OPEN]: BookOpen,
  [CategoryIconName.SOFA]: Sofa,
  [CategoryIconName.MESSAGE_CIRCLE]: MessageCircle,
  [CategoryIconName.PEN_LINE]: PenLine,
  [CategoryIconName.REFRESH_CW]: RefreshCw,
  [CategoryIconName.MOON]: Moon,
};

/**
 * Resolves a typed `CategoryIconName` to its Lucide vector icon component.
 */
export function getCategoryIcon(iconName: CategoryIconName): CategoryLucideIcon {
  return CATEGORY_ICON_MAP[iconName] ?? Sparkles;
}
