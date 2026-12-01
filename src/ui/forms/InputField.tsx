import React from 'react';
import { type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { FormFieldWrapper } from './FormFieldWrapper';
import { getControlSurfaceClasses } from './controlSurfaceClasses';

export interface InputFieldProps
  extends Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      keyof FormFieldControlProps | 'size'
    >,
    FormFieldControlProps<string | number | readonly string[], React.ChangeEvent<HTMLInputElement>> {
  ref?: React.Ref<HTMLInputElement>;
  /** Muted placeholder text displayed when the input value is empty. */
  placeholder?: string;
  /**
   * Native HTML input type attribute (e.g. `'text'`, `'email'`, `'password'`, `'search'`).
   * @default 'text'
   */
  type?: React.HTMLInputTypeAttribute;
  /** Optional decorative icon or element positioned inside the leading edge of the input. */
  leftElement?: React.ReactNode;
  /** Optional action button, badge, or icon positioned inside the trailing edge of the input. */
  rightElement?: React.ReactNode;
  /** Uses compact height (`h-control-compact`, 32px) for inline toolbars and dense panels. */
  compact?: boolean;
}

/**
 * Single-line text input with integrated label, optional badge, helper hint,
 * live character counter (shown at ≥80% of `maxLength`), and `role="alert"` error messaging.
 */
export function InputField(props: InputFieldProps): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps(props);
  const {
    ref,
    leftElement,
    rightElement,
    compact = false,
    className,
    type = 'text',
    ...inputProps
  } = restProps;

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div className="relative flex items-center">
        {leftElement && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none flex items-center">
            {leftElement}
          </div>
        )}

        <input
          {...controlProps}
          {...inputProps}
          ref={ref}
          type={type}
          className={cn(
            getControlSurfaceClasses({
              hasError: wrapperProps.hasError,
              disabled: inputProps.disabled,
              compact,
              interactiveHover: true,
              focusWithinVisible: true,
            }),
            'py-0 placeholder:text-content-placeholder focus:outline-none',
            leftElement ? 'pl-9' : 'pl-control-x',
            rightElement ? 'pr-10' : 'pr-control-x',
            className
          )}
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
