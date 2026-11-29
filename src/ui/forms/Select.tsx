import React, { useMemo, useCallback } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';
import { IconSize, IconTone, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps, useDropdownListbox } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { Icon } from '../Icon';
import { FormFieldWrapper } from './FormFieldWrapper';
import { DropdownListbox, DropdownOptionItem } from './DropdownListbox';
import { getControlSurfaceClasses } from './controlSurfaceClasses';

export interface SelectOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string>
  extends FormFieldControlProps<T, T | undefined> {
  ref?: React.Ref<HTMLButtonElement>;
  /** Selectable option items rendered inside the portaled listbox menu. */
  options: SelectOption<T>[];
  /**
   * Muted text shown when no option is currently selected.
   * @default 'Select an option...'
   */
  placeholder?: string;
  /** Optional uppercase section heading inside the top of the dropdown menu. */
  headerLabel?: string;
  /**
   * Message displayed inside the dropdown when `options` is empty.
   * @default 'No options available.'
   */
  emptyStateMessage?: React.ReactNode;
  /** Default leading icon shown in the trigger button when the selected option has no custom `icon`. */
  leftIcon?: React.ReactNode;
  /**
   * Renders an inline clear (`X`) button when a value is selected, invoking `onChange(undefined)`.
   * @default false
   */
  allowClear?: boolean;
  /** Uses compact height (`h-control-compact`, 32px) for inline toolbars and dense panels. */
  compact?: boolean;
  /** Additional Tailwind utility classes applied to the combobox trigger button. */
  buttonClassName?: string;
  /** Additional Tailwind utility classes applied to the portaled dropdown listbox. */
  dropdownClassName?: string;
}

/**
 * Custom WAI-ARIA combobox/listbox dropdown supporting option sublabels, icons,
 * disabled items, clear button (`allowClear`), and keyboard navigation.
 */
export function Select<T extends string = string>(props: SelectProps<T>): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps({
    ...props,
    labelOptional: props.labelOptional ?? (props.allowClear ? undefined : false),
  });
  const {
    ref,
    options,
    value,
    disabled,
    onChange,
    placeholder = 'Select an option...',
    headerLabel,
    emptyStateMessage = 'No options available.',
    leftIcon,
    allowClear = false,
    compact = false,
    buttonClassName = '',
    dropdownClassName = '',
    className = '',
  } = restProps;

  const {
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = controlProps;

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.value === value),
    [options, value]
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const isOptionDisabled = useCallback(
    (index: number) => Boolean(options[index]?.disabled),
    [options]
  );

  const handleSelectIndex = (index: number) => {
    const selected = options[index];
    if (selected && !selected.disabled && onChange) {
      onChange(selected.value);
    }
  };

  const {
    isOpen,
    setIsOpen,
    highlightedIndex,
    safeHighlightedIndex,
    containerRef,
    panelRef,
    itemRefs,
    listenKeyDown,
    actionSelectIndex,
    actionHoverIndex,
  } = useDropdownListbox({
    optionsCount: options.length,
    onSelectIndex: handleSelectIndex,
    isOptionDisabled,
    disabled,
    closeOnSelect: true,
    selectOnSpace: true,
    initialSelectedIndex: selectedIndex >= 0 ? selectedIndex : 0,
  });

  const setContainerRef = useCallback<React.RefCallback<HTMLDivElement>>(
    (el) => {
      containerRef.current = el ?? undefined;
    },
    [containerRef]
  );

  const listboxId = `${id}-listbox`;

  const actionToggleOpen = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const actionClearValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!disabled && onChange) {
      onChange(undefined);
    }
  };

  const actionClickOption = (index: number) => () => {
    actionSelectIndex(index);
  };

  const activeDescendantId =
    isOpen && options.length > 0
      ? `${id}-option-${safeHighlightedIndex}`
      : undefined;

  const canClear = Boolean(allowClear && value !== undefined && !disabled);
  const leadingIcon = selectedOption?.icon ?? leftIcon;

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div
        ref={setContainerRef}
        className={cn('relative w-full', className)}
      >
        <button
          {...controlProps}
          ref={ref}
          type="button"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={activeDescendantId}
          aria-haspopup="listbox"
          disabled={disabled}
          onClick={actionToggleOpen}
          onKeyDown={listenKeyDown}
          className={cn(
            getControlSurfaceClasses({
              hasError: wrapperProps.hasError,
              isActive: isOpen,
              disabled,
              compact,
              interactiveHover: true,
              focusWithinVisible: true,
            }),
            'flex items-center justify-between gap-2 px-control-x shadow-sm cursor-pointer text-left select-none',
            disabled && 'pointer-events-none',
            buttonClassName
          )}
        >
          {/* Left Content Slot */}
          <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
            {leadingIcon && (
              <span className="inline-flex items-center justify-center shrink-0 text-content-muted">{leadingIcon}</span>
            )}

            {selectedOption ? (
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="truncate text-content-primary font-medium">
                  {selectedOption.label}
                </span>
                {selectedOption.sublabel && (
                  <span className="hidden sm:inline text-caption truncate">
                    ({selectedOption.sublabel})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-content-placeholder truncate">{placeholder}</span>
            )}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 shrink-0 text-content-muted">
            {canClear && <span className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <Icon
              icon={ChevronDown}
              size={IconSize.MD}
              tone={isOpen ? IconTone.ACCENT : IconTone.MUTED}
              className={cn('transition-transform duration-micro ease-decelerate', isOpen && 'rotate-180')}
            />
          </div>
        </button>

        {canClear && (
          <button
            type="button"
            onClick={actionClearValue}
            className="absolute right-9 top-1/2 -translate-y-1/2 inline-flex items-center justify-center text-content-muted hover:text-content-secondary cursor-pointer p-0.5 rounded-compact transition-colors"
            aria-label="Clear selection"
          >
            <Icon icon={X} size={IconSize.SM} />
          </button>
        )}

        {/* Dropdown Options Listbox on separate portal layer */}
        <DropdownListbox
          id={id}
          listboxId={listboxId}
          isOpen={isOpen}
          panelRef={panelRef}
          anchorRef={containerRef}
          ariaLabel={ariaLabel || (wrapperProps.label ? `${wrapperProps.label} options` : 'Options')}
          ariaLabelledBy={ariaLabelledBy || (!ariaLabel && wrapperProps.label ? wrapperProps.labelId : undefined)}
          headerLabel={headerLabel}
          emptyStateMessage={emptyStateMessage}
          className={dropdownClassName}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isHighlighted = idx === highlightedIndex;

            return (
              <DropdownOptionItem
                key={option.value}
                id={`${id}-option-${idx}`}
                itemRef={(el) => {
                  itemRefs.current[idx] = el;
                }}
                isSelected={isSelected}
                isHighlighted={isHighlighted}
                disabled={option.disabled}
                onClick={actionClickOption(idx)}
                onMouseEnter={actionHoverIndex(idx)}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
                  {option.icon && (
                    <span className="inline-flex items-center justify-center shrink-0 text-content-muted">{option.icon}</span>
                  )}
                  <div className="flex flex-col min-w-0 truncate">
                    <span
                      className={cn(
                        'truncate',
                        isSelected ? 'text-accent-content font-semibold' : 'text-content-secondary font-medium'
                      )}
                    >
                      {option.label}
                    </span>
                    {option.sublabel && (
                      <span className="text-caption truncate">
                        {option.sublabel}
                      </span>
                    )}
                  </div>
                </div>

                {isSelected && (
                  <Icon icon={Check} size={IconSize.SM} tone={IconTone.ACCENT} />
                )}
              </DropdownOptionItem>
            );
          })}
        </DropdownListbox>
      </div>
    </FormFieldWrapper>
  );
}
