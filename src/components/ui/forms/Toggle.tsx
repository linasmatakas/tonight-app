import React from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { FormFieldWrapper } from './FormFieldWrapper';
import { BaseFormFieldProps, useFormFieldProps } from './types';
import { LabelAsTag, FormFieldLayout } from '../../../types';

export interface ToggleProps extends BaseFormFieldProps {
  ref?: React.Ref<HTMLButtonElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  activeText?: string;
  inactiveText?: string;
}

export function Toggle(props: ToggleProps): React.ReactElement {
  const { wrapperProps, controlProps, fieldA11y, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
  });
  const {
    ref,
    checked,
    onChange,
    activeText = 'ON',
    inactiveText = 'OFF',
    'aria-label': ariaLabel,
    'aria-labelledby': explicitAriaLabelledBy,
  } = restProps;

  const {
    id,
    name,
    disabled,
    className,
  } = controlProps;

  const actionToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <FormFieldWrapper
      {...wrapperProps}
      layout={FormFieldLayout.HORIZONTAL}
      fieldA11y={fieldA11y}
      wrapperClassName={`rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3.5 ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${wrapperProps.wrapperClassName || ''}`}
    >
      <button
        ref={ref}
        id={id}
        name={name}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={explicitAriaLabelledBy || (wrapperProps.label ? fieldA11y.labelId : undefined)}
        aria-label={ariaLabel}
        aria-disabled={disabled}
        aria-invalid={fieldA11y.hasError ? true : undefined}
        aria-describedby={fieldA11y.ariaDescribedBy}
        disabled={disabled}
        onClick={actionToggle}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition shrink-0 ${
          checked
            ? 'border-indigo-500/50 bg-indigo-600/20 text-indigo-300'
            : 'border-zinc-700 bg-zinc-800 text-zinc-400'
        } ${disabled ? 'cursor-not-allowed' : ''} ${className}`}
      >
        {checked ? (
          <>
            <span>{activeText}</span>
            <ToggleRight className="h-4 w-4 text-indigo-400" />
          </>
        ) : (
          <>
            <span>{inactiveText}</span>
            <ToggleLeft className="h-4 w-4 text-zinc-500" />
          </>
        )}
      </button>
    </FormFieldWrapper>
  );
}
