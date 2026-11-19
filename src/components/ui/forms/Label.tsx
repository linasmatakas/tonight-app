import React from 'react';
import {
  LabelVariant,
  LabelSize,
  LabelAsTag,
} from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface LabelProps extends React.HTMLAttributes<HTMLElement> {
  /** Optional DOM element ID. */
  id?: string;
  /** ID of the target form control (`<label for="...">`). Automatically stripped when `as` is not `LabelAsTag.LABEL`. */
  htmlFor?: string;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Label text or inline content. */
  children?: React.ReactNode;
  /** Typography and color preset. */
  variant?: LabelVariant;
  /** Font size scale. */
  size?: LabelSize;
  /** Appends a muted `(optional)` suffix (or custom string when a string is passed). */
  optional?: boolean | string;
  /** Optional leading icon rendered beside the label text. */
  icon?: React.ReactNode;
  /** Semantic HTML tag used to render the label element. */
  as?: LabelAsTag;
}

/**
 * Form and section label primitive supporting uppercase tracking presets,
 * leading icons, `(optional)` indicator, and polymorphic `<label>`, `<span>`, or `<div>` rendering.
 */
export function Label({
  children,
  variant = LabelVariant.UPPERCASE,
  size = LabelSize.XS,
  optional = false,
  icon,
  as: Component = LabelAsTag.LABEL,
  className = '',
  id,
  htmlFor,
  ...props
}: LabelProps): React.ReactElement {
  const sizeClasses: Record<LabelSize, string> = {
    [LabelSize.TWO_XS]: 'text-micro',
    [LabelSize.XS]: 'text-body-small',
    [LabelSize.SM]: 'text-body',
    [LabelSize.MD]: 'text-subheading',
  };

  const variantClasses: Record<LabelVariant, string> = {
    [LabelVariant.UPPERCASE]: 'font-semibold uppercase tracking-wider text-content-secondary',
    [LabelVariant.UPPERCASE_LIGHT]: 'font-semibold uppercase tracking-wider text-content-primary',
    [LabelVariant.UPPERCASE_MUTED]: 'font-semibold uppercase tracking-wider text-content-muted',
    [LabelVariant.UPPERCASE_SUBTLE]: 'font-semibold uppercase tracking-wider text-content-muted',
    [LabelVariant.UPPERCASE_ACCENT]: 'font-semibold uppercase tracking-wider text-accent-content',
    [LabelVariant.DEFAULT]: 'font-medium text-content-secondary',
    [LabelVariant.MUTED]: 'font-normal text-content-muted',
    [LabelVariant.SUBTLE]: 'font-medium text-content-muted',
    [LabelVariant.SECONDARY]: 'font-semibold text-content-secondary',
  };

  const isBlock = (className ?? '').includes('block') || (className ?? '').includes('w-full');
  const baseDisplay = isBlock ? 'block' : 'inline-flex items-center gap-1.5';

  const combinedClassName = cn(
    baseDisplay,
    sizeClasses[size] || sizeClasses[LabelSize.XS],
    variantClasses[variant] || variantClasses[LabelVariant.UPPERCASE],
    className
  );

  // If rendered as non-label, strip htmlFor to satisfy HTML semantics
  const elementProps = Component === LabelAsTag.LABEL ? { ...props, htmlFor, id } : { ...props, id };

  return (
    <Component {...elementProps} className={combinedClassName}>
      {icon && <span className="inline-flex shrink-0 text-content-muted">{icon}</span>}
      <span>{children}</span>
      {optional && (
        <span className="text-micro font-normal lowercase tracking-normal text-content-muted ml-1">
          ({typeof optional === 'string' ? optional : 'optional'})
        </span>
      )}
    </Component>
  );
}
