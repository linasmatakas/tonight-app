import React from 'react';
import { Button } from './Button';
import { ButtonVariant, ButtonSize } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional DOM element ID. */
  id?: string;
  ref?: React.Ref<HTMLButtonElement>;
  /** Visual color and emphasis style. */
  variant?: ButtonVariant;
  /** Square button dimension scale. */
  size?: ButtonSize;
  /** Icon node rendered centered inside the button. */
  icon: React.ReactNode;
  /** Mandatory screen-reader accessible label describing the button action. */
  'aria-label': string;
  /** Optional native hover tooltip text. */
  title?: string;
  /** Replaces the icon with an animated spinner and sets `aria-busy="true"`. */
  isLoading?: boolean;
  /** Disables interaction and applies muted styling. */
  disabled?: boolean;
  /** Tab navigation index override (`0` for focusable, `-1` to skip). */
  tabIndex?: number;
  /** Click handler invoked on activation. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Additional Tailwind utility classes. */
  className?: string;
}

const iconSizeClasses: Record<ButtonSize, string> = {
  [ButtonSize.XS]: 'h-7 w-7 p-1 rounded-compact',
  [ButtonSize.SM]: 'h-8 w-8 p-1.5 rounded-compact',
  [ButtonSize.MD]: 'h-9 w-9 p-2 rounded-control',
  [ButtonSize.ICON]: 'h-9 w-9 p-2 rounded-control',
  [ButtonSize.LG]: 'h-11 w-11 sm:h-12 sm:w-12 p-2.5 rounded-surface',
};

/**
 * Accessible, compact icon-only action button with mandatory `aria-label`
 * and integrated loading spinner state.
 */
export function IconButton({
  ref,
  variant = ButtonVariant.GHOST,
  size = ButtonSize.SM,
  icon,
  'aria-label': ariaLabel,
  isLoading = false,
  disabled = false,
  tabIndex = 0,
  className,
  ...rest
}: IconButtonProps): React.ReactElement {
  return (
    <Button
      {...rest}
      ref={ref}
      type="button"
      variant={variant}
      size={size === ButtonSize.MD ? ButtonSize.ICON : size}
      isLoading={isLoading}
      disabled={disabled}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      className={cn('aspect-square shrink-0', iconSizeClasses[size], className)}
    >
      {isLoading ? undefined : icon}
    </Button>
  );
}
