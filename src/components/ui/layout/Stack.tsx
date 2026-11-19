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

export interface StackProps extends React.HTMLAttributes<HTMLDivElement>, LayoutGapFlags {
  /** Semantic vertical spacing token between child elements (prefer boolean shorthands like `none`, `xs`, `sm`, `lg`). */
  gap?: LayoutGap;
  /** Cross-axis alignment of stacked children. */
  align?: LayoutAlign;
  /** Main-axis vertical distribution of stacked children. */
  justify?: LayoutJustify;
  /** Shorthand for `justify={LayoutJustify.BETWEEN}`. */
  between?: boolean;
  /** Shorthand for centering children on both axes unless overridden by `align` or `justify`. */
  center?: boolean;
  /** Stretches container to 100% width of its parent. */
  fullWidth?: boolean;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Child elements arranged vertically. */
  children?: React.ReactNode;
}

/**
 * Pure vertical flex layout primitive for spacing and alignment (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `form`, `section`, `between`, `center`).
 */
export function Stack({
  gap,
  none,
  xs,
  sm,
  md,
  lg,
  xl,
  form,
  section,
  align,
  justify,
  between = false,
  center = false,
  fullWidth = false,
  className,
  children,
  ...rest
}: StackProps): React.ReactElement {
  const resolvedGap = resolveLayoutGap({ gap, none, xs, sm, md, lg, xl, form, section }, LayoutGap.MD);
  const resolvedAlign = align ?? (center ? LayoutAlign.CENTER : LayoutAlign.STRETCH);
  const resolvedJustify =
    justify ?? (between ? LayoutJustify.BETWEEN : center ? LayoutJustify.CENTER : LayoutJustify.START);

  return (
    <div
      {...rest}
      className={cn(
        'flex flex-col',
        layoutGapClasses[resolvedGap],
        layoutAlignClasses[resolvedAlign],
        resolvedJustify !== LayoutJustify.START && layoutJustifyClasses[resolvedJustify],
        fullWidth && 'w-full',
        className
      )}
    >
      {children}
    </div>
  );
}

