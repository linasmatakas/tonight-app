import React from 'react';
import {
  SegmentedControlSize,
  SegmentedControlRole,
  LabelAsTag,
  type FormFieldControlProps,
} from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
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

export interface SegmentedControlProps<T extends string = string>
  extends FormFieldControlProps<T> {
  ref?: React.Ref<HTMLDivElement>;
  /** Mutually exclusive segment options to render. */
  options: SegmentedControlOption<T>[];
  /**
   * Height, padding, and typography scale of the segmented track.
   * @default SegmentedControlSize.SM
   */
  size?: SegmentedControlSize;
  /**
   * Expands the track to 100% width with equal-width segment columns.
   * @default false
   */
  fullWidth?: boolean;
  /**
   * WAI-ARIA container semantics (`RADIOGROUP` for form fields, `TABLIST` for view switchers).
   * @default SegmentedControlRole.TABLIST
   */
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
 * Mutually exclusive segmented option selector supporting radiogroup or tablist semantics,
 * roving tabIndex keyboard navigation, and customizable size scales.
 */
export function SegmentedControl<T extends string = string>(
  props: SegmentedControlProps<T>
): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
  });
  const {
    ref,
    options,
    value,
    disabled,
    onChange,
    size = SegmentedControlSize.SM,
    fullWidth = false,
    role = SegmentedControlRole.TABLIST,
    className = '',
  } = restProps;

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange: (val) => onChange?.(val),
    disabled,
  });

  const isTablist = role === SegmentedControlRole.TABLIST;
  const containerRole = isTablist ? 'tablist' : 'radiogroup';
  const itemRole = isTablist ? 'tab' : 'radio';

  const styles = sizeStyles[size];

  const actionSelectOption = (optionValue: T) => () => {
    if (!disabled) {
      onChange?.(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div
        {...controlProps}
        ref={ref}
        role={containerRole}
        aria-disabled={disabled}
        aria-orientation="horizontal"
        className={`${
          fullWidth ? 'w-full grid grid-flow-col auto-cols-fr' : 'inline-flex items-center'
        } bg-zinc-900/90 border backdrop-blur-sm select-none ${
          wrapperProps.hasError
            ? 'border-rose-500/80 ring-1 ring-rose-500/30'
            : 'border-zinc-800'
        } ${styles.container} ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = Boolean(disabled || option.disabled);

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
