/**
 * Strongly-typed UI Component Variant & Dimension Enums
 *
 * Centralizes all UI element variants, sizes, and layout placements
 * to eliminate loose or magic string literals across UI components.
 */

// Button Variants & Sizes
export enum ButtonVariant {
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  OUTLINE = 'outline',
  GHOST = 'ghost',
  DANGER = 'danger',
  GRADIENT = 'gradient',
}

export enum ButtonSize {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  ICON = 'icon',
}

// Badge Variants & Sizes
export enum BadgeVariant {
  DEFAULT = 'default',
  VIOLET = 'violet',
  AMBER = 'amber',
  EMERALD = 'emerald',
  ROSE = 'rose',
  INDIGO = 'indigo',
  OUTLINE = 'outline',
  GHOST = 'ghost',
}

export enum BadgeSize {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
}

// Selectable Item Variants
export enum SelectableItemVariant {
  CARD = 'card',
  CHIP = 'chip',
  TILE = 'tile',
}

// Card Variants
export enum CardVariant {
  DEFAULT = 'default',
  ELEVATED = 'elevated',
  GLASS = 'glass',
  INTERACTIVE = 'interactive',
}

// Modal Max Widths
export enum ModalMaxWidth {
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
  TWO_XL = '2xl',
  THREE_XL = '3xl',
  FOUR_XL = '4xl',
  FIVE_XL = '5xl',
}

// Tooltip Placements
export enum TooltipPlacement {
  TOP = 'top',
  BOTTOM = 'bottom',
  LEFT = 'left',
  RIGHT = 'right',
  AUTO = 'auto',
}

// Avatar Sizes & Colors
export enum AvatarSize {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
}

export enum AvatarColor {
  VIOLET = 'violet',
  INDIGO = 'indigo',
  AMBER = 'amber',
  EMERALD = 'emerald',
  ROSE = 'rose',
  ZINC = 'zinc',
  CYAN = 'cyan',
  FUCHSIA = 'fuchsia',
  BLUE = 'blue',
  ORANGE = 'orange',
}

// Skeleton Variants
export enum SkeletonVariant {
  TEXT = 'text',
  CIRCULAR = 'circular',
  RECTANGULAR = 'rectangular',
  ROUNDED = 'rounded',
}

// Label Variants & Sizes
export enum LabelVariant {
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

export enum LabelSize {
  TWO_XS = '2xs',
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
}

export enum LabelAsTag {
  LABEL = 'label',
  SPAN = 'span',
  P = 'p',
  DIV = 'div',
}

// Segmented Control Sizes
export enum SegmentedControlSize {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
}

// Segmented Control Roles
export enum SegmentedControlRole {
  RADIOGROUP = 'radiogroup',
  TABLIST = 'tablist',
}

// Toast Role
export enum ToastRole {
  ALERT = 'alert',
  STATUS = 'status',
}

// Button As Tag
export enum ButtonAsTag {
  BUTTON = 'button',
  A = 'a',
}

// Selectable Item Role
export enum SelectableItemRole {
  CHECKBOX = 'checkbox',
  RADIO = 'radio',
  TAB = 'tab',
  BUTTON = 'button',
}

// Form Field Layout
export enum FormFieldLayout {
  VERTICAL = 'vertical',
  HORIZONTAL = 'horizontal',
}

// JS DOM Hook Attributes
export enum JsDomAttr {
  FIELD = 'data-js-field',
}


