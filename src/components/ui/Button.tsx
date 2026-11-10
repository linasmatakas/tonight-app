import React from 'react';
import { Loader2 } from 'lucide-react';
import { ButtonVariant, ButtonSize, ButtonAsTag } from '#shared/types';

export interface BaseButtonProps {
  ref?: React.Ref<HTMLButtonElement | HTMLAnchorElement>;
  /** Visual color and emphasis style. */
  variant?: ButtonVariant;
  /** Height, padding, and typography scale. */
  size?: ButtonSize;
  /** Replaces leading icon with an animated spinner and sets `aria-busy="true"`. */
  isLoading?: boolean;
  /** Disables interaction and applies muted styling. */
  disabled?: boolean;
  /** Optional leading icon element rendered before button children. */
  leftIcon?: React.ReactNode;
  /** Optional trailing icon element rendered after button children (hidden while loading). */
  rightIcon?: React.ReactNode;
  /** Stretches button to 100% of its parent container width. */
  fullWidth?: boolean;
  /** Truncates label text with an ellipsis when constrained. */
  truncate?: boolean;
  /** Click handler invoked when the button or link is activated. */
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Button label or inner content. */
  children?: React.ReactNode;
}

export type ButtonAsButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    /** Polymorphic element tag to render. */
    as?: ButtonAsTag.BUTTON;
    href?: undefined;
  };

export type ButtonAsAnchorProps = BaseButtonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> & {
    /** Polymorphic element tag to render. */
    as?: ButtonAsTag.A;
    /** Destination URL when rendering as an anchor element. */
    href: string;
  };

export type ButtonProps = ButtonAsButtonProps | ButtonAsAnchorProps;

const variantStyles: Record<ButtonVariant, string> = {
  [ButtonVariant.PRIMARY]:
    'bg-violet-600 text-white hover:bg-violet-500 border border-violet-500/40 shadow-sm shadow-violet-600/20 active:scale-[0.98]',
  [ButtonVariant.SECONDARY]:
    'bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white border border-zinc-800 active:scale-[0.98]',
  [ButtonVariant.OUTLINE]:
    'bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-white border border-zinc-700/80 active:scale-[0.98]',
  [ButtonVariant.GHOST]:
    'bg-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100 border border-transparent active:scale-[0.98]',
  [ButtonVariant.DANGER]:
    'bg-rose-600/10 text-rose-400 hover:bg-rose-600/20 border border-rose-500/30 active:scale-[0.98]',
  [ButtonVariant.GRADIENT]:
    'bg-gradient-to-r from-violet-600 via-indigo-600 to-amber-500 text-white hover:opacity-95 shadow-lg shadow-violet-600/25 active:scale-[0.98]',
};

const sizeStyles: Record<ButtonSize, string> = {
  [ButtonSize.XS]: 'px-2.5 py-1 text-[11px] font-medium rounded-lg gap-1.5',
  [ButtonSize.SM]: 'px-3 py-1.5 text-xs font-semibold rounded-xl gap-1.5',
  [ButtonSize.MD]: 'px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl gap-2',
  [ButtonSize.LG]: 'px-5 py-2.5 sm:py-3 text-sm sm:text-base font-bold rounded-2xl gap-2.5',
  [ButtonSize.ICON]: 'p-2 sm:p-2.5 text-xs rounded-xl aspect-square items-center justify-center',
};

/**
 * Action trigger supporting semantic variants, leading/trailing icons,
 * loading spinners, and polymorphic `<button>` or `<a>` rendering.
 */
export function Button({
  ref,
  as = ButtonAsTag.BUTTON,
  href,
  variant = ButtonVariant.PRIMARY,
  size = ButtonSize.MD,
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  truncate = false,
  className = '',
  children,
  disabled = false,
  ...rest
}: ButtonProps): React.ReactElement {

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

    // Render semantic anchor tag when href or as={ButtonAsTag.A} is provided
    if (as === ButtonAsTag.A || href !== undefined) {
      const anchorProps = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
      const actionAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (disabled || isLoading) {
          e.preventDefault();
          return;
        }
        anchorProps.onClick?.(e);
      };

      return (
        <a
          {...anchorProps}
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={disabled || isLoading ? undefined : href}
          aria-disabled={disabled || isLoading ? 'true' : undefined}
          tabIndex={disabled || isLoading ? -1 : anchorProps.tabIndex}
          onClick={actionAnchorClick}
          className={baseClasses}
        >
          {content}
        </a>
      );
    }

    // Default semantic button element
    const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button
        {...buttonProps}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={buttonProps.type || 'button'}
        disabled={disabled || isLoading}
        aria-busy={isLoading ? 'true' : undefined}
        className={baseClasses}
      >
        {content}
      </button>
    );
}
