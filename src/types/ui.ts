/**
 * Strongly-typed UI Component Variant & Dimension Enums
 *
 * Centralizes all UI element variants, sizes, and layout placements
 * to eliminate loose or magic string literals across UI components.
 */

// Button Variants & Sizes
export enum ButtonVariantEnum {
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  OUTLINE = 'outline',
  GHOST = 'ghost',
  DANGER = 'danger',
  GRADIENT = 'gradient',
}
export type ButtonVariant = ButtonVariantEnum | `${ButtonVariantEnum}`;
export const ButtonVariant = ButtonVariantEnum;

export enum ButtonSizeEnum {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  ICON = 'icon',
}
export type ButtonSize = ButtonSizeEnum | `${ButtonSizeEnum}`;
export const ButtonSize = ButtonSizeEnum;

// Badge Variants & Sizes
export enum BadgeVariantEnum {
  DEFAULT = 'default',
  VIOLET = 'violet',
  AMBER = 'amber',
  EMERALD = 'emerald',
  ROSE = 'rose',
  INDIGO = 'indigo',
  OUTLINE = 'outline',
  GHOST = 'ghost',
}
export type BadgeVariant = BadgeVariantEnum | `${BadgeVariantEnum}`;
export const BadgeVariant = BadgeVariantEnum;

export enum BadgeSizeEnum {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
}
export type BadgeSize = BadgeSizeEnum | `${BadgeSizeEnum}`;
export const BadgeSize = BadgeSizeEnum;

// Selectable Item Variants
export enum SelectableItemVariantEnum {
  CARD = 'card',
  CHIP = 'chip',
  TILE = 'tile',
}
export type SelectableItemVariant = SelectableItemVariantEnum | `${SelectableItemVariantEnum}`;
export const SelectableItemVariant = SelectableItemVariantEnum;

// Card Variants
export enum CardVariantEnum {
  DEFAULT = 'default',
  ELEVATED = 'elevated',
  GLASS = 'glass',
  INTERACTIVE = 'interactive',
}
export type CardVariant = CardVariantEnum | `${CardVariantEnum}`;
export const CardVariant = CardVariantEnum;

// Modal Max Widths
export enum ModalMaxWidthEnum {
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
  TWO_XL = '2xl',
  THREE_XL = '3xl',
  FOUR_XL = '4xl',
  FIVE_XL = '5xl',
}
export type ModalMaxWidth = ModalMaxWidthEnum | `${ModalMaxWidthEnum}`;
export const ModalMaxWidth = ModalMaxWidthEnum;

// Tooltip Placements
export enum TooltipPlacementEnum {
  TOP = 'top',
  BOTTOM = 'bottom',
  LEFT = 'left',
  RIGHT = 'right',
  AUTO = 'auto',
}
export type TooltipPlacement = TooltipPlacementEnum | `${TooltipPlacementEnum}`;
export const TooltipPlacement = TooltipPlacementEnum;

// Avatar Sizes
export enum AvatarSizeEnum {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
}
export type AvatarSize = AvatarSizeEnum | `${AvatarSizeEnum}`;
export const AvatarSize = AvatarSizeEnum;

// Skeleton Variants
export enum SkeletonVariantEnum {
  TEXT = 'text',
  CIRCULAR = 'circular',
  RECTANGULAR = 'rectangular',
  ROUNDED = 'rounded',
}
export type SkeletonVariant = SkeletonVariantEnum | `${SkeletonVariantEnum}`;
export const SkeletonVariant = SkeletonVariantEnum;

// Label Variants & Sizes
export enum LabelVariantEnum {
  UPPERCASE = 'uppercase',
  UPPERCASE_LIGHT = 'uppercase-light',
  UPPERCASE_MUTED = 'uppercase-muted',
  UPPERCASE_SUBTLE = 'uppercase-subtle',
  UPPERCASE_ACCENT = 'uppercase-accent',
  DEFAULT = 'default',
  MUTED = 'muted',
  SUBTLE = 'subtle',
  SECONDARY = 'secondary',
}
export type LabelVariant = LabelVariantEnum | `${LabelVariantEnum}`;
export const LabelVariant = LabelVariantEnum;

export enum LabelSizeEnum {
  TWO_XS = '2xs',
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
}
export type LabelSize = LabelSizeEnum | `${LabelSizeEnum}`;
export const LabelSize = LabelSizeEnum;

export enum LabelAsTagEnum {
  LABEL = 'label',
  SPAN = 'span',
  P = 'p',
  DIV = 'div',
}
export type LabelAsTag = LabelAsTagEnum | `${LabelAsTagEnum}`;
export const LabelAsTag = LabelAsTagEnum;

// Segmented Control Sizes
export enum SegmentedControlSizeEnum {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
}
export type SegmentedControlSize = SegmentedControlSizeEnum | `${SegmentedControlSizeEnum}`;
export const SegmentedControlSize = SegmentedControlSizeEnum;

// Toast Role
export enum ToastRoleEnum {
  ALERT = 'alert',
  STATUS = 'status',
}
export type ToastRole = ToastRoleEnum | `${ToastRoleEnum}`;
export const ToastRole = ToastRoleEnum;
