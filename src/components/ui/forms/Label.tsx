import React from 'react';
import {
  LabelVariant,
  LabelSize,
  LabelAsTag,
} from '#shared/types';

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
    [LabelSize.TWO_XS]: 'text-[9px] sm:text-[10px]',
    [LabelSize.XS]: 'text-xs',
    [LabelSize.SM]: 'text-sm',
    [LabelSize.MD]: 'text-base',
  };

  const variantClasses: Record<LabelVariant, string> = {
    [LabelVariant.UPPERCASE]: 'font-semibold uppercase tracking-wider text-zinc-300',
    [LabelVariant.UPPERCASE_LIGHT]: 'font-semibold uppercase tracking-wider text-zinc-200',
    [LabelVariant.UPPERCASE_MUTED]: 'font-semibold uppercase tracking-wider text-zinc-400',
    [LabelVariant.UPPERCASE_SUBTLE]: 'font-semibold uppercase tracking-wider text-zinc-500',
    [LabelVariant.UPPERCASE_ACCENT]: 'font-semibold uppercase tracking-wider text-violet-300',
    [LabelVariant.DEFAULT]: 'font-medium text-zinc-200',
    [LabelVariant.MUTED]: 'font-normal text-zinc-400',
    [LabelVariant.SUBTLE]: 'font-medium text-zinc-400',
    [LabelVariant.SECONDARY]: 'font-semibold text-zinc-200',
  };

  const isBlock = className.includes('block') || className.includes('w-full');
  const baseDisplay = isBlock ? 'block' : 'inline-flex items-center gap-1.5';

  const combinedClassName = `${baseDisplay} ${sizeClasses[size] || sizeClasses[LabelSize.XS]} ${variantClasses[variant] || variantClasses[LabelVariant.UPPERCASE]} ${className}`.trim();

  // If rendered as non-label, strip htmlFor to satisfy HTML semantics
  const elementProps = Component === LabelAsTag.LABEL ? { ...props, htmlFor, id } : { ...props, id };

  return (
    <Component {...elementProps} className={combinedClassName}>
      {icon && <span className="inline-flex shrink-0 text-zinc-400">{icon}</span>}
      <span>{children}</span>
      {optional && (
        <span className="text-[10px] font-normal lowercase tracking-normal text-zinc-500 ml-1">
          ({typeof optional === 'string' ? optional : 'optional'})
        </span>
      )}
    </Component>
  );
}
