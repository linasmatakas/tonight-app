import React from 'react';
import { Button } from './Button';
import { ButtonVariant, ButtonSize } from '#shared/types';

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
  className = '',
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
      className={`!aspect-square !p-1.5 shrink-0 ${className}`}
    >
      {isLoading ? undefined : icon}
    </Button>
  );
}
