import React from 'react';
import { type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface InputFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onBlur' | 'value' | 'onChange'>,
    FormFieldControlProps<string | number | readonly string[], React.ChangeEvent<HTMLInputElement>> {
  ref?: React.Ref<HTMLInputElement>;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function InputField(props: InputFieldProps): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps(props);
  const { ref, leftElement, rightElement, className = '', ...inputProps } = restProps;
  const hasCustomTextSize = /\btext-(xs|sm|base|lg|xl|2xl|\[[^\]]+\])\b/.test(className);

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div className="relative flex items-center">
        {leftElement && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none flex items-center">
            {leftElement}
          </div>
        )}

        <input
          ref={ref}
          {...controlProps}
          {...inputProps}
          className={`w-full rounded-xl border ${
            hasCustomTextSize ? '' : 'text-xs'
          } text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus-visible:outline-none ${
            leftElement ? 'pl-9' : 'pl-3.5'
          } ${rightElement ? 'pr-10' : 'pr-3.5'} py-2.5 ${
            wrapperProps.hasError
              ? 'border-rose-500/80 bg-rose-950/20 focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/40'
              : 'border-zinc-800 bg-zinc-900/90 focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/50'
          } ${inputProps.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        />

        {rightElement && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}
