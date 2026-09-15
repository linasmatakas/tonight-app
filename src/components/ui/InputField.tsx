import React from 'react';
import { FormFieldError } from './FormFieldError';
import { Label, LabelProps } from './Label';
import { LabelVariantEnum } from '../../types';

export interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  labelVariant?: LabelProps['variant'];
  labelExtra?: React.ReactNode;
  labelOptional?: boolean | string;
  labelRequired?: boolean;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
  touched?: boolean;
  hint?: string;
  wrapperClassName?: string;
  errorId?: string;
}

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  (
    {
      label,
      labelVariant = LabelVariantEnum.UPPERCASE,
      labelExtra,
      labelOptional,
      labelRequired,
      icon,
      leftIcon,
      rightElement,
      rightIcon,
      error,
      touched = false,
      hint,
      id,
      errorId,
      className = '',
      wrapperClassName = '',
      ...props
    },
    ref
  ) => {
    const hasError = Boolean(touched && error);
    const activeIcon = icon || leftIcon;
    const activeRight = rightElement || rightIcon;

    return (
      <div className={`space-y-1 ${wrapperClassName}`}>
        {(label || labelExtra) && (
          <div className="flex items-center justify-between">
            {label && (
              <Label htmlFor={id} variant={labelVariant} optional={labelOptional} required={labelRequired}>
                {label}
              </Label>
            )}
            {labelExtra}
          </div>
        )}

        <div className="relative flex items-center">
          {activeIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
              {activeIcon}
            </div>
          )}

          <input
            ref={ref}
            id={id}
            className={`w-full rounded-xl border text-xs text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none ${
              activeIcon ? 'pl-9' : 'pl-3.5'
            } ${activeRight ? 'pr-10' : 'pr-3.5'} py-2.5 ${
              hasError
                ? 'border-rose-500/80 bg-rose-950/20 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/40'
                : 'border-zinc-800 bg-zinc-900/90 focus:border-violet-500 focus:ring-1 focus:ring-violet-500'
            } ${className}`}
            {...props}
          />

          {activeRight && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
              {activeRight}
            </div>
          )}
        </div>

        <FormFieldError id={errorId || (id ? `${id}-error` : undefined)} error={error} touched={touched} />

        {hint && !hasError && (
          <p className="text-[11px] text-zinc-400 leading-relaxed">{hint}</p>
        )}
      </div>
    );
  }
);

InputField.displayName = 'InputField';
