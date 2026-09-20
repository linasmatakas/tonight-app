import React from 'react';
import { Button } from './Button';
import { ButtonVariant, ButtonSize } from '../../types';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon: React.ReactNode;
  'aria-label': string;
  isLoading?: boolean;
  className?: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      variant = ButtonVariant.GHOST,
      size = ButtonSize.SM,
      icon,
      'aria-label': ariaLabel,
      isLoading = false,
      className = '',
      ...rest
    },
    ref
  ) => {
    return (
      <Button
        ref={ref}
        type="button"
        variant={variant}
        size={size === ButtonSize.MD ? ButtonSize.ICON : size}
        isLoading={isLoading}
        aria-label={ariaLabel}
        className={`!aspect-square !p-1.5 shrink-0 ${className}`}
        {...rest}
      >
        {icon}
      </Button>
    );
  }
);

IconButton.displayName = 'IconButton';
