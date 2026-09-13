import React from 'react';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children?: React.ReactNode;
  variant?:
    | 'uppercase'
    | 'uppercase-light'
    | 'uppercase-muted'
    | 'uppercase-subtle'
    | 'uppercase-accent'
    | 'default'
    | 'muted'
    | 'subtle'
    | 'secondary';
  size?: '2xs' | 'xs' | 'sm' | 'md';
  required?: boolean;
  optional?: boolean | string;
  icon?: React.ReactNode;
  extra?: React.ReactNode;
  as?: 'label' | 'span' | 'p' | 'div';
}

export const Label: React.FC<LabelProps> = ({
  children,
  variant = 'uppercase',
  size = 'xs',
  required = false,
  optional = false,
  icon,
  extra,
  as: Component = 'label',
  className = '',
  id,
  htmlFor,
  ...props
}) => {
  const sizeClasses = {
    '2xs': 'text-[9px] sm:text-[10px]',
    xs: 'text-xs',
    sm: 'text-sm',
    md: 'text-base',
  }[size];

  const variantClasses = {
    uppercase: 'font-semibold uppercase tracking-wider text-zinc-300',
    'uppercase-light': 'font-semibold uppercase tracking-wider text-zinc-200',
    'uppercase-muted': 'font-semibold uppercase tracking-wider text-zinc-400',
    'uppercase-subtle': 'font-semibold uppercase tracking-wider text-zinc-500',
    'uppercase-accent': 'font-semibold uppercase tracking-wider text-violet-300',
    default: 'font-medium text-zinc-200',
    muted: 'font-normal text-zinc-400',
    subtle: 'font-medium text-zinc-400',
    secondary: 'font-semibold text-zinc-200',
  }[variant];

  const isBlock = className.includes('block') || className.includes('w-full');
  const baseDisplay = isBlock ? 'block' : 'inline-flex items-center gap-1.5';

  const combinedClassName = `${baseDisplay} ${sizeClasses} ${variantClasses} ${className}`.trim();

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
