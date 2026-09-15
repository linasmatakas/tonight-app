import React from 'react';
import {
  LabelVariant,
  LabelVariantEnum,
  LabelSize,
  LabelSizeEnum,
  LabelAsTag,
  LabelAsTagEnum,
} from '../../types';

export { LabelVariantEnum, LabelSizeEnum, LabelAsTagEnum };
export type { LabelVariant, LabelSize, LabelAsTag };

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children?: React.ReactNode;
  variant?: LabelVariant;
  size?: LabelSize;
  required?: boolean;
  optional?: boolean | string;
  icon?: React.ReactNode;
  extra?: React.ReactNode;
  as?: LabelAsTag;
}

export const Label: React.FC<LabelProps> = ({
  children,
  variant = LabelVariantEnum.UPPERCASE,
  size = LabelSizeEnum.XS,
  required = false,
  optional = false,
  icon,
  extra,
  as: Component = LabelAsTagEnum.LABEL,
  className = '',
  id,
  htmlFor,
  ...props
}) => {
  const sizeClasses: Record<LabelSizeEnum, string> = {
    [LabelSizeEnum.TWO_XS]: 'text-[9px] sm:text-[10px]',
    [LabelSizeEnum.XS]: 'text-xs',
    [LabelSizeEnum.SM]: 'text-sm',
    [LabelSizeEnum.MD]: 'text-base',
  };

  const variantClasses: Record<LabelVariantEnum, string> = {
    [LabelVariantEnum.UPPERCASE]: 'font-semibold uppercase tracking-wider text-zinc-300',
    [LabelVariantEnum.UPPERCASE_LIGHT]: 'font-semibold uppercase tracking-wider text-zinc-200',
    [LabelVariantEnum.UPPERCASE_MUTED]: 'font-semibold uppercase tracking-wider text-zinc-400',
    [LabelVariantEnum.UPPERCASE_SUBTLE]: 'font-semibold uppercase tracking-wider text-zinc-500',
    [LabelVariantEnum.UPPERCASE_ACCENT]: 'font-semibold uppercase tracking-wider text-violet-300',
    [LabelVariantEnum.DEFAULT]: 'font-medium text-zinc-200',
    [LabelVariantEnum.MUTED]: 'font-normal text-zinc-400',
    [LabelVariantEnum.SUBTLE]: 'font-medium text-zinc-400',
    [LabelVariantEnum.SECONDARY]: 'font-semibold text-zinc-200',
  };

  const isBlock = className.includes('block') || className.includes('w-full');
  const baseDisplay = isBlock ? 'block' : 'inline-flex items-center gap-1.5';

  const combinedClassName = `${baseDisplay} ${sizeClasses[size as LabelSizeEnum] || sizeClasses[LabelSizeEnum.XS]} ${variantClasses[variant as LabelVariantEnum] || variantClasses[LabelVariantEnum.UPPERCASE]} ${className}`.trim();

  // If rendered as non-label, strip htmlFor to satisfy HTML semantics
  const elementProps = Component === 'label' ? { htmlFor, id, ...props } : { id, ...props };

  const labelContent = (
    <Component className={combinedClassName} {...elementProps}>
      {icon && <span className="inline-flex shrink-0 text-zinc-400">{icon}</span>}
      <span>{children}</span>
      {required && (
        <span className="text-rose-400 font-bold ml-0.5" title="Required">
          *
        </span>
      )}
      {optional && (
        <span className="text-[10px] font-normal lowercase tracking-normal text-zinc-500 ml-1">
          ({typeof optional === 'string' ? optional : 'optional'})
        </span>
      )}
    </Component>
  );

  if (extra) {
    return (
      <div className="flex items-center justify-between gap-2">
        {labelContent}
        {typeof extra === 'string' ? (
          <span className="text-[10px] text-zinc-500">{extra}</span>
        ) : (
          extra
        )}
      </div>
    );
  }

  return labelContent;
};
