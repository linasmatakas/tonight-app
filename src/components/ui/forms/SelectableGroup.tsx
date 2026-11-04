import React from 'react';
import {
  SelectableItemVariant,
  SelectableItemRole,
  LabelAsTag,
  type FormFieldControlProps,
} from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
import { FormFieldWrapper } from './FormFieldWrapper';
import { SelectableItem } from './SelectableItem';
import { useRovingOptionSelect } from './useRovingOptionSelect';

export interface SelectableOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  accentColor?: string;
  disabled?: boolean;
  title?: string;
}

export type SelectableGroupColumns = 2 | 3 | 4;

const COLUMNS_GRID_CLASSES: Record<SelectableGroupColumns, string> = {
  2: 'grid grid-cols-2 gap-2',
  3: 'grid grid-cols-3 sm:grid-cols-3 gap-1.5',
  4: 'grid grid-cols-4 sm:grid-cols-4 gap-1.5',
};

export interface BaseSelectableGroupProps<T extends string = string>
  extends FormFieldControlProps<T, T | undefined> {
  ref?: React.Ref<HTMLDivElement>;
  options: SelectableOption<T>[];
  variant?: SelectableItemVariant;
  columns?: SelectableGroupColumns;
  gridClassName?: string;
}

export type SelectableGroupProps<T extends string = string> = Omit<
  BaseSelectableGroupProps<T>,
  'onChange'
> &
  (
    | {
        allowDeselect: true;
        onChange: (value: T | undefined) => void;
      }
    | {
        allowDeselect?: false;
        onChange: (value: T) => void;
      }
  );

/**
 * Standard single-select option group (chips, cards, tiles) with FormFieldWrapper,
 * WAI-ARIA radiogroup semantics, roving tabindex, and arrow-key keyboard navigation.
 */
export function SelectableGroup<T extends string = string>(
  props: SelectableGroupProps<T>
): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps({
    ...props,
    labelAs: props.labelAs || LabelAsTag.SPAN,
    labelOptional: props.labelOptional ?? (props.allowDeselect ? undefined : false),
  });
  const {
    ref,
    options,
    value,
    disabled,
    onChange,
    variant = SelectableItemVariant.CARD,
    columns,
    allowDeselect = false,
    gridClassName = '',
    className = '',
  } = restProps as BaseSelectableGroupProps<T> & {
    allowDeselect?: boolean;
    onChange: (value?: T) => void;
  };

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange: (val) => onChange(val),
    disabled,
  });

  const defaultGridClass = columns
    ? COLUMNS_GRID_CLASSES[columns]
    : variant === SelectableItemVariant.CHIP
    ? 'flex flex-wrap gap-1.5'
    : variant === SelectableItemVariant.TILE
    ? 'grid gap-2'
    : 'grid grid-cols-2 sm:grid-cols-4 gap-2';

  const actionSelect = (optionValue: T) => () => {
    if (disabled) {
      return;
    }
    if (allowDeselect && value === optionValue) {
      (onChange as (val?: T) => void)(undefined);
    } else {
      onChange(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div
        ref={ref}
        {...controlProps}
        role="radiogroup"
        aria-disabled={disabled}
        className={`${gridClassName || defaultGridClass} ${
          disabled ? 'opacity-50 pointer-events-none' : ''
        } ${className}`}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = Boolean(disabled || option.disabled);

          return (
            <SelectableItem
              key={option.value}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              variant={variant}
              isSelected={isSelected}
              disabled={isOptionDisabled}
              onClick={actionSelect(option.value)}
              onKeyDown={listenKeyDown}
              tabIndex={getTabIndex(option.value, index)}
              role={SelectableItemRole.RADIO}
              label={option.label}
              sublabel={option.sublabel}
              icon={option.icon}
              badge={option.badge}
              accentColor={option.accentColor}
              title={option.title}
            />
          );
        })}
      </div>
    </FormFieldWrapper>
  );
}
