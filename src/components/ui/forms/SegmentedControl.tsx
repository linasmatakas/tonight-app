import React from 'react';
import { SegmentedControlSize, SegmentedControlRole, LabelAsTag } from '../../../types';
import { BaseFormFieldProps, useFormFieldProps } from './types';
import { FormFieldWrapper } from './FormFieldWrapper';
import { useRovingOptionSelect } from './useRovingOptionSelect';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
  ariaControls?: string;
}

export interface SegmentedControlProps<T extends string = string> extends BaseFormFieldProps {
  ref?: React.Ref<HTMLDivElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: SegmentedControlSize;
  fullWidth?: boolean;
  role?: SegmentedControlRole;
}

const sizeStyles: Record<
  SegmentedControlSize,
  {
    container: string;
    item: string;
  }
> = {
  [SegmentedControlSize.XS]: {
    container: 'p-0.5 rounded-lg text-[11px]',
    item: 'py-1 px-2 gap-1 rounded-md',
  },
  [SegmentedControlSize.SM]: {
    container: 'p-1 rounded-xl text-xs',
    item: 'py-1.5 px-3 gap-1.5 rounded-lg font-medium',
  },
  [SegmentedControlSize.MD]: {
    container: 'p-1.5 rounded-xl text-xs sm:text-sm',
    item: 'py-2 px-3.5 gap-2 rounded-lg font-semibold',
  },
  [SegmentedControlSize.LG]: {
    container: 'p-1.5 rounded-2xl text-sm sm:text-base',
    item: 'py-2.5 px-4 gap-2 rounded-xl font-bold',
  },
};

/**
 * SegmentedControl - mutually exclusive option selector supporting both
 * WAI-ARIA radiogroup (default for form/filter value selection) and tablist (for view/tab switching).
 * Roving tabindex and arrow-key navigation provided by useRovingOptionSelect.
 */
export function SegmentedControl<T extends string = string>(
  props: SegmentedControlProps<T>
): React.ReactElement {
  const { wrapperProps, controlProps, fieldA11y, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
  });
  const {
    ref,
    options,
    value,
    onChange,
    size = SegmentedControlSize.SM,
    fullWidth = false,
    role = SegmentedControlRole.RADIOGROUP,
    'aria-label': ariaLabel,
    'aria-labelledby': explicitAriaLabelledBy,
  } = restProps;

  const {
    id,
    disabled,
    className,
  } = controlProps;

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange,
    disabled,
  });

  const isTablist = role === SegmentedControlRole.TABLIST;
  const containerRole = isTablist ? 'tablist' : 'radiogroup';
  const itemRole = isTablist ? 'tab' : 'radio';

  const styles = sizeStyles[size];

  const actionSelectOption = (optionValue: T) => () => {
    if (!disabled) {
      onChange(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps} fieldA11y={fieldA11y}>
      <div
        ref={ref}
        id={id}
        role={containerRole}
        aria-labelledby={explicitAriaLabelledBy || (wrapperProps.label ? fieldA11y.labelId : undefined)}
        aria-label={ariaLabel}
        aria-describedby={fieldA11y.ariaDescribedBy}
        aria-disabled={disabled}
        aria-orientation="horizontal"
        className={`${
          fullWidth ? 'w-full grid grid-flow-col auto-cols-fr' : 'inline-flex items-center'
        } bg-zinc-900/90 border border-zinc-800 backdrop-blur-sm select-none ${
          styles.container
        } ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = disabled || Boolean(option.disabled);

          return (
            <button
              key={option.value}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role={itemRole}
              aria-selected={isTablist ? isSelected : undefined}
              aria-checked={isTablist ? undefined : isSelected}
              aria-controls={isTablist ? option.ariaControls : undefined}
              tabIndex={getTabIndex(option.value, index)}
              disabled={isOptionDisabled}
              onClick={actionSelectOption(option.value)}
              onKeyDown={listenKeyDown}
              className={`relative flex items-center justify-center transition-all ${
                styles.item
              } ${
                isSelected
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
              } ${isOptionDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {option.icon && <span className="shrink-0 inline-flex items-center">{option.icon}</span>}
              <span className="truncate">{option.label}</span>
              {option.badge && <span className="shrink-0">{option.badge}</span>}
            </button>
          );
        })}
      </div>
    </FormFieldWrapper>
  );
}
