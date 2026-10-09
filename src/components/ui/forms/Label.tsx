import React from 'react';
import {
  LabelVariant,
  LabelSize,
  LabelAsTag,
} from '../../../types';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  id?: string;
  htmlFor?: string;
  className?: string;
  children?: React.ReactNode;
  variant?: LabelVariant;
  size?: LabelSize;
  optional?: boolean | string;
  icon?: React.ReactNode;
  labelExtra?: React.ReactNode;
  as?: LabelAsTag;
}

export function Label({
  children,
  variant = LabelVariant.UPPERCASE,
  size = LabelSize.XS,
  optional = false,
  icon,
  labelExtra,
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
  const elementProps = Component === LabelAsTag.LABEL ? { htmlFor, id, ...props } : { id, ...props };

  const labelContent = (
    <Component className={combinedClassName} {...elementProps}>
      {icon && <span className="inline-flex shrink-0 text-zinc-400">{icon}</span>}
      <span>{children}</span>
      {optional && (
        <span className="text-[10px] font-normal lowercase tracking-normal text-zinc-500 ml-1">
          ({typeof optional === 'string' ? optional : 'optional'})
        </span>
      )}
    </Component>
  );

  if (labelExtra) {
    return (
      <div className="flex items-center justify-between gap-2">
        {labelContent}
        {typeof labelExtra === 'string' ? (
          <span className="text-[10px] text-zinc-500">{labelExtra}</span>
        ) : (
          labelExtra
        )}
      </div>
    );
  }

  return labelContent;
}
