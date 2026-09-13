import React from 'react';
import { Button, ButtonVariant, ButtonSize } from './Button';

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
      variant = 'ghost',
      size = 'sm',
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
        size={size === 'md' ? 'icon' : size}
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
