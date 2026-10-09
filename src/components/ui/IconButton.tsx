import React from 'react';
import { Button } from './Button';
import { ButtonVariant, ButtonSize } from '#shared/types';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  id?: string;
  ref?: React.Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon: React.ReactNode;
  'aria-label': string;
  title?: string;
  isLoading?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  className?: string;
}

export function IconButton({
  ref,
  variant = ButtonVariant.GHOST,
  size = ButtonSize.SM,
  icon,
  'aria-label': ariaLabel,
  isLoading = false,
  className = '',
  ...rest
}: IconButtonProps): React.ReactElement {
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
