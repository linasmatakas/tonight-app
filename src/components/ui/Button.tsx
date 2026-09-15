import React from 'react';
import { Loader2 } from 'lucide-react';
import { ButtonVariant, ButtonVariantEnum, ButtonSize, ButtonSizeEnum } from '../../types';

export { ButtonVariantEnum, ButtonSizeEnum };
export type { ButtonVariant, ButtonSize };

export interface BaseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  truncate?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export type ButtonAsButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    as?: 'button';
    href?: undefined;
  };

export type ButtonAsAnchorProps = BaseButtonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> & {
    as?: 'a';
    href: string;
    disabled?: boolean;
  };

export type ButtonProps = ButtonAsButtonProps | ButtonAsAnchorProps;

const variantStyles: Record<ButtonVariantEnum, string> = {
  [ButtonVariantEnum.PRIMARY]:
    'bg-violet-600 text-white hover:bg-violet-500 border border-violet-500/40 shadow-sm shadow-violet-600/20 active:scale-[0.98]',
  [ButtonVariantEnum.SECONDARY]:
    'bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white border border-zinc-800 active:scale-[0.98]',
  [ButtonVariantEnum.OUTLINE]:
    'bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-white border border-zinc-700/80 active:scale-[0.98]',
  [ButtonVariantEnum.GHOST]:
    'bg-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100 border border-transparent active:scale-[0.98]',
  [ButtonVariantEnum.DANGER]:
    'bg-rose-600/10 text-rose-400 hover:bg-rose-600/20 border border-rose-500/30 active:scale-[0.98]',
  [ButtonVariantEnum.GRADIENT]:
    'bg-gradient-to-r from-violet-600 via-indigo-600 to-amber-500 text-white hover:opacity-95 shadow-lg shadow-violet-600/25 active:scale-[0.98]',
};

const sizeStyles: Record<ButtonSizeEnum, string> = {
  [ButtonSizeEnum.XS]: 'px-2.5 py-1 text-[11px] font-medium rounded-lg gap-1.5',
  [ButtonSizeEnum.SM]: 'px-3 py-1.5 text-xs font-semibold rounded-xl gap-1.5',
  [ButtonSizeEnum.MD]: 'px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl gap-2',
  [ButtonSizeEnum.LG]: 'px-5 py-2.5 sm:py-3 text-sm sm:text-base font-bold rounded-2xl gap-2.5',
  [ButtonSizeEnum.ICON]: 'p-2 sm:p-2.5 text-xs rounded-xl aspect-square items-center justify-center',
};

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (props, ref) => {
    const {
      as,
      href,
      variant = ButtonVariantEnum.PRIMARY,
      size = ButtonSizeEnum.MD,
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      truncate = false,
      className = '',
      children,
      disabled,
      ...rest
    } = props;

    const baseClasses = `inline-flex items-center justify-center font-medium transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 ${
      variantStyles[variant]
    } ${sizeStyles[size]} ${fullWidth ? 'w-full' : ''} ${
      disabled || isLoading ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
    } ${className}`;

    const content = (
      <>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
        )}
        {children !== undefined && (
          truncate ? <span className="truncate">{children}</span> : children
        )}
        {!isLoading && rightIcon && (
          <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
        )}
      </>
    );

    // Render semantic anchor tag when href or as="a" is provided
    if (as === 'a' || href !== undefined) {
      const anchorProps = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={disabled || isLoading ? undefined : href}
          aria-disabled={disabled || isLoading ? 'true' : undefined}
          tabIndex={disabled || isLoading ? -1 : anchorProps.tabIndex}
          onClick={(e) => {
            if (disabled || isLoading) {
              e.preventDefault();
              return;
            }
            anchorProps.onClick?.(e);
          }}
          className={baseClasses}
          {...anchorProps}
        >
          {content}
        </a>
      );
    }

    // Default semantic button element
    const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={buttonProps.type || 'button'}
        disabled={disabled || isLoading}
        aria-busy={isLoading ? 'true' : undefined}
        className={baseClasses}
        {...buttonProps}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';
