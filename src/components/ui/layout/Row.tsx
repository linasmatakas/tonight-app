import React from 'react';
import { LayoutGap, LayoutAlign, LayoutJustify } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import {
  type LayoutGapFlags,
  resolveLayoutGap,
  layoutGapClasses,
  layoutAlignClasses,
  layoutJustifyClasses,
} from './layoutClasses';

export interface RowProps extends React.HTMLAttributes<HTMLDivElement>, LayoutGapFlags {
  /** Semantic horizontal spacing token between child elements (prefer boolean shorthands like `xs`, `sm`, `md`). */
  gap?: LayoutGap;
  /** Cross-axis vertical alignment of row items. */
  align?: LayoutAlign;
  /** Main-axis horizontal distribution of row items. */
  justify?: LayoutJustify;
  /** Shorthand for `justify={LayoutJustify.BETWEEN}`. */
  between?: boolean;
  /** Shorthand for centering items on both axes unless overridden by `align` or `justify`. */
  center?: boolean;
  /** Allows items to wrap onto multiple lines when constrained. */
  wrap?: boolean;
  /** Stretches container to 100% width of its parent. */
  fullWidth?: boolean;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Child elements arranged horizontally. */
  children?: React.ReactNode;
}

/**
 * Pure horizontal flex layout primitive for spacing and alignment (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `form`, `section`, `between`, `center`, `wrap`).
 */
export function Row({
  gap,
  none,
  xs,
  sm,
  md,
  lg,
  xl,
  form,
  section,
  align = LayoutAlign.CENTER,
  justify,
  between = false,
  center = false,
  wrap = false,
  fullWidth = false,
  className,
  children,
  ...rest
}: RowProps): React.ReactElement {
  const resolvedGap = resolveLayoutGap({ gap, none, xs, sm, md, lg, xl, form, section }, LayoutGap.SM);
  const resolvedJustify =
    justify ?? (between ? LayoutJustify.BETWEEN : center ? LayoutJustify.CENTER : LayoutJustify.START);

  return (
    <div
      {...rest}
      className={cn(
        'flex flex-row',
        wrap && 'flex-wrap',
        layoutGapClasses[resolvedGap],
        layoutAlignClasses[align],
        resolvedJustify !== LayoutJustify.START && layoutJustifyClasses[resolvedJustify],
        fullWidth && 'w-full',
        className
      )}
    >
      {children}
    </div>
  );
}

