import React from 'react';
import { AlertCircle } from 'lucide-react';
import { IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Icon } from '../Icon';

export interface FieldErrorProps {
  id?: string;
  error?: string;
  className?: string;
}

export function FieldError({
  id,
  error,
  className,
}: FieldErrorProps): React.ReactElement | undefined {
  if (!error) {return undefined;}

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={cn(
        'mt-1.5 flex items-center gap-1.5 text-body-small text-danger-content font-medium transition-all duration-micro ease-decelerate',
        className
      )}
    >
      <Icon icon={AlertCircle} size={IconSize.SM} tone={IconTone.DANGER} />
      <span>{error}</span>
    </div>
  );
}
