import React, { useLayoutEffect, useRef } from 'react';
import { SelectableItemVariant, SelectableItemRole, LabelAsTag, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps, useRovingOptionSelect } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { FormFieldWrapper } from './FormFieldWrapper';
import { SelectableItem } from './SelectableItem';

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

const VARIANT_GRID_CLASSES: Record<SelectableItemVariant, string> = {
  [SelectableItemVariant.CHIP]: 'flex flex-wrap gap-1.5',
  [SelectableItemVariant.TILE]: 'grid gap-2',
  [SelectableItemVariant.CARD]: 'grid grid-cols-2 sm:grid-cols-4 gap-2',
};

const COLUMNS_GRID_CLASSES: Record<SelectableGroupColumns, string> = {
  2: 'grid grid-cols-2 gap-2',
  3: 'grid grid-cols-3 gap-1.5',
  4: 'grid grid-cols-4 gap-1.5',
};

export interface BaseSelectableGroupProps<T extends string = string> extends FormFieldControlProps<T, T | undefined> {
  ref?: React.Ref<HTMLDivElement>;
  /** Option items rendered inside the `role="radiogroup"` container. */
  options: SelectableOption<T>[];
  /**
   * Visual geometry applied to each item (`CARD`, `CHIP`, or `TILE`).
   * @default SelectableItemVariant.CARD
   */
  variant?: SelectableItemVariant;
  /**
   * Explicit grid column count (`2`, `3`, or `4`) for `CARD` and `TILE` layouts.
   * @default 4
   */
  columns?: SelectableGroupColumns;
  /**
   * Allows clicking the currently active option a second time to clear selection (`undefined`).
   * @default false
   */
  allowDeselect?: boolean;
  /** Custom Tailwind grid or flex layout classes overriding the default column preset. */
  gridClassName?: string;
  /** Optional callback notified whenever the active option element changes. */
  onActiveOptionChange?: (element: HTMLButtonElement | undefined) => void;
}

export type SelectableGroupProps<T extends string = string> = Omit<
  BaseSelectableGroupProps<T>,
  'onChange' | 'allowDeselect'
> &
  (
    | {
        /** Allows clicking the currently active option a second time to clear selection (`undefined`). */
        allowDeselect: true;
        /** Value update dispatcher wired to `fieldStore` with optional `onCustomChange` cascading resets. */
        onChange?: (value: NoInfer<T> | undefined) => void;
      }
    | {
        /**
         * Allows clicking the currently active option a second time to clear selection (`undefined`).
         * @default false
         */
        allowDeselect?: false;
        /** Value update dispatcher wired to `fieldStore` with optional `onCustomChange` cascading resets. */
        onChange?: (value: NoInfer<T>) => void;
      }
  );

/**
 * Single-select option group (`role="radiogroup"`) supporting chip, card, and tile layouts,
 * roving tabIndex keyboard navigation, and optional deselect behavior.
 */
export function SelectableGroup<T extends string = string>(props: SelectableGroupProps<T>): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps<
    BaseSelectableGroupProps<T> & {
      onChange?: (value: T | undefined) => void;
    }
  >({
    ...props,
    onChange: props.onChange as ((value: T | undefined) => void) | undefined,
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
    onActiveOptionChange,
    className = '',
  } = restProps;

  const { itemRefs, getTabIndex, listenKeyDown } = useRovingOptionSelect({
    options,
    value,
    onChange: onChange ? (nextValue: T) => onChange(nextValue) : undefined,
    disabled,
  });

  const onActiveOptionChangeRef = useRef(onActiveOptionChange);
  onActiveOptionChangeRef.current = onActiveOptionChange;

  useLayoutEffect(() => {
    const selectedIndex = options.findIndex((option) => option.value === value);
    onActiveOptionChangeRef.current?.(selectedIndex >= 0 ? itemRefs.current[selectedIndex] : undefined);
  }, [options, value, itemRefs]);

  const defaultGridClass = columns ? COLUMNS_GRID_CLASSES[columns] : VARIANT_GRID_CLASSES[variant];

  const actionSelect = (optionValue: T) => () => {
    if (disabled) {
      return;
    }
    if (allowDeselect && value === optionValue) {
      onChange?.(undefined);
    } else {
      onChange?.(optionValue);
    }
  };

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div
        {...controlProps}
        ref={ref}
        role="radiogroup"
        aria-disabled={disabled}
        className={cn(gridClassName || defaultGridClass, disabled && 'opacity-50 pointer-events-none', className)}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isOptionDisabled = Boolean(disabled || option.disabled);

          return (
            <SelectableItem
              key={option.value}
              ref={(el) => {
                itemRefs.current[index] = el ?? undefined;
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
