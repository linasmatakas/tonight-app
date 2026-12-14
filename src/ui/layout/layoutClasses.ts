import { LayoutGap, LayoutAlign, LayoutJustify } from '#shared/types';

export interface LayoutGapFlags {
  /** Overrides gap to `LayoutGap.NONE` (0px). */
  none?: boolean;
  /** Overrides gap to `LayoutGap.XS` (4px). */
  xs?: boolean;
  /** Overrides gap to `LayoutGap.SM` (8px). */
  sm?: boolean;
  /** Overrides gap to `LayoutGap.MD` (12px). */
  md?: boolean;
  /** Overrides gap to `LayoutGap.LG` (16px). */
  lg?: boolean;
  /** Overrides gap to `LayoutGap.XL` (24px). */
  xl?: boolean;
  /** Overrides gap to `LayoutGap.FORM` (`--spacing-form`). */
  form?: boolean;
  /** Overrides gap to `LayoutGap.SECTION` (`--spacing-section`). */
  section?: boolean;
}

export function resolveLayoutGap(flags: LayoutGapFlags & { gap?: LayoutGap }, fallback: LayoutGap): LayoutGap {
  if (flags.gap !== undefined) {
    return flags.gap;
  }
  if (flags.none) {
    return LayoutGap.NONE;
  }
  if (flags.xs) {
    return LayoutGap.XS;
  }
  if (flags.sm) {
    return LayoutGap.SM;
  }
  if (flags.md) {
    return LayoutGap.MD;
  }
  if (flags.lg) {
    return LayoutGap.LG;
  }
  if (flags.xl) {
    return LayoutGap.XL;
  }
  if (flags.form) {
    return LayoutGap.FORM;
  }
  if (flags.section) {
    return LayoutGap.SECTION;
  }
  return fallback;
}

export function resolveLayoutJustify(
  justify: LayoutJustify | undefined,
  between: boolean,
  center: boolean,
): LayoutJustify {
  if (justify !== undefined) {
    return justify;
  }
  if (between) {
    return LayoutJustify.BETWEEN;
  }
  return center ? LayoutJustify.CENTER : LayoutJustify.START;
}

export const layoutGapClasses: Record<LayoutGap, string> = {
  [LayoutGap.NONE]: 'gap-0',
  [LayoutGap.XS]: 'gap-1',
  [LayoutGap.SM]: 'gap-2',
  [LayoutGap.MD]: 'gap-3',
  [LayoutGap.LG]: 'gap-4',
  [LayoutGap.XL]: 'gap-6',
  [LayoutGap.FORM]: 'gap-form',
  [LayoutGap.SECTION]: 'gap-section',
};

export const layoutAlignClasses: Record<LayoutAlign, string> = {
  [LayoutAlign.START]: 'items-start',
  [LayoutAlign.CENTER]: 'items-center',
  [LayoutAlign.END]: 'items-end',
  [LayoutAlign.STRETCH]: 'items-stretch',
  [LayoutAlign.BASELINE]: 'items-baseline',
};

export const layoutJustifyClasses: Record<LayoutJustify, string> = {
  [LayoutJustify.START]: 'justify-start',
  [LayoutJustify.CENTER]: 'justify-center',
  [LayoutJustify.END]: 'justify-end',
  [LayoutJustify.BETWEEN]: 'justify-between',
  [LayoutJustify.AROUND]: 'justify-around',
  [LayoutJustify.EVENLY]: 'justify-evenly',
};
