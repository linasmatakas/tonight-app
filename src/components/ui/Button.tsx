import React from 'react';
import { Loader2 } from 'lucide-react';
import { ButtonVariant, ButtonSize, ButtonAsTag, IconSize } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Icon } from './Icon';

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
  /** Rounds corners into a full pill shape. */
  pill?: boolean;
  /** Uses compact metadata-pill padding and `text-micro` typography. */
  compact?: boolean;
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
    'bg-accent-fill text-white hover:bg-accent-fill-hover border border-accent-line shadow-sm shadow-accent-fill/25 active:scale-[0.98]',
  [ButtonVariant.SECONDARY]:
    'bg-surface-secondary text-content-secondary hover:bg-surface-tertiary hover:text-content-primary border border-line-default active:scale-[0.98]',
  [ButtonVariant.OUTLINE]:
    'bg-transparent text-content-secondary hover:bg-surface-secondary hover:text-content-primary border border-line-strong active:scale-[0.98]',
  [ButtonVariant.GHOST]:
    'bg-transparent text-content-muted hover:bg-surface-tertiary hover:text-content-primary border border-transparent active:scale-[0.98]',
  [ButtonVariant.ACCENT_GHOST]:
    'bg-transparent text-accent-content hover:bg-accent-surface hover:text-content-primary border border-transparent active:scale-[0.98]',
  [ButtonVariant.DANGER]:
    'bg-danger-surface text-danger-content hover:border-danger-fill border border-danger-line active:scale-[0.98]',
  [ButtonVariant.DANGER_GHOST]:
    'bg-transparent text-content-muted border border-transparent hover:border-danger-line hover:bg-danger-surface hover:text-danger-content active:scale-[0.98]',
  [ButtonVariant.WARNING]:
    'bg-warning-fill text-app-surface hover:opacity-90 border border-transparent font-bold shadow-sm active:scale-[0.98]',
  [ButtonVariant.WARNING_SOFT]:
    'bg-warning-surface text-warning-content border border-warning-line hover:border-warning-fill active:scale-[0.98]',
  [ButtonVariant.SUCCESS_SOFT]:
    'bg-success-surface text-success-content border border-success-line hover:border-success-fill active:scale-[0.98]',
  [ButtonVariant.CONTRAST]:
    'bg-content-primary text-app-surface hover:bg-content-secondary border border-transparent font-bold active:scale-[0.98]',
  [ButtonVariant.GRADIENT]:
    'bg-gradient-to-r from-accent-fill via-indigo-600 to-warning-fill text-white hover:opacity-95 shadow-lg shadow-accent-fill/25 active:scale-[0.98]',
  [ButtonVariant.LINK]:
    'bg-transparent text-accent-content hover:text-content-primary border-transparent underline underline-offset-4',
  [ButtonVariant.ACCENT_SOFT]:
    'bg-accent-surface text-accent-content border border-accent-line hover:bg-accent-surface-hover active:scale-[0.98]',
};

const sizeStyles: Record<ButtonSize, string> = {
  [ButtonSize.XS]: 'px-2.5 py-1 text-body-small font-medium rounded-compact gap-1.5',
  [ButtonSize.SM]: 'px-3 py-1.5 text-body-small font-semibold rounded-control gap-1.5',
  [ButtonSize.MD]: 'px-4 py-2 text-body-small sm:text-body font-semibold rounded-control gap-2',
  [ButtonSize.LG]: 'px-5 py-2.5 sm:py-3 text-body sm:text-subheading font-bold rounded-surface gap-2.5',
  [ButtonSize.ICON]: 'h-9 w-9 p-2 text-body-small rounded-control aspect-square items-center justify-center',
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
  pill = false,
  compact = false,
  className,
  children,
  disabled = false,
  ...rest
}: ButtonProps): React.ReactElement {

    const baseClasses = cn(
      'inline-flex items-center justify-center font-medium transition-all select-none focus-ring',
      variantStyles[variant],
      variant === ButtonVariant.LINK
        ? cn(
            'p-0 h-auto rounded-compact font-medium',
            size === ButtonSize.XS && 'text-micro',
            size === ButtonSize.SM && 'text-body-small'
          )
        : compact
        ? 'px-2 py-0.5 text-micro font-medium rounded-compact gap-1'
        : sizeStyles[size],
      pill && 'rounded-full',
      fullWidth && 'w-full',
      disabled || isLoading ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
      className
    );

    const content = (
      <>
        {isLoading ? (
          <Icon icon={Loader2} size={IconSize.MD} spin />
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
