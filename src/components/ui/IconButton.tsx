import React from 'react';
import { Button } from './Button';
import { ButtonVariant, ButtonSize, ButtonVariantEnum, ButtonSizeEnum } from '../../types';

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
      variant = ButtonVariantEnum.GHOST,
      size = ButtonSizeEnum.SM,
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
        size={size === ButtonSizeEnum.MD ? ButtonSizeEnum.ICON : size}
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
