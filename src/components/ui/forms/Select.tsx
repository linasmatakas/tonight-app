import React, { useMemo, useCallback } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';
import { type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
import { FormFieldWrapper } from './FormFieldWrapper';
import { useDropdownListbox, DropdownListbox, DropdownOptionItem } from './dropdown';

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
  /**
   * Additional Tailwind utility classes applied to the combobox trigger button.
   * @default ''
   */
  buttonClassName?: string;
  /**
   * Additional Tailwind utility classes applied to the portaled dropdown listbox.
   * @default ''
   */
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
      <div ref={containerRef} className={`relative w-full ${className}`}>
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
          className={`flex items-center justify-between gap-2 rounded-xl border bg-zinc-900/90 px-3.5 py-2.5 text-xs text-zinc-100 transition shadow-sm w-full min-w-0 cursor-pointer text-left select-none ${
            wrapperProps.hasError
              ? 'border-rose-500/80 bg-rose-950/20'
              : isOpen
              ? 'border-violet-500 ring-2 ring-violet-500/20 bg-zinc-900'
              : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850'
          } ${disabled ? 'opacity-50 pointer-events-none cursor-not-allowed' : ''} ${buttonClassName}`}
        >
          {/* Left Content Slot */}
          <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
            {leadingIcon && (
              <span className="shrink-0 text-zinc-400">{leadingIcon}</span>
            )}

            {selectedOption ? (
              <div className="flex items-center gap-1.5 truncate">
                <span className="truncate text-zinc-100 font-medium">
                  {selectedOption.label}
                </span>
                {selectedOption.sublabel && (
                  <span className="hidden sm:inline text-zinc-500 text-[11px] truncate">
                    ({selectedOption.sublabel})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-zinc-500 truncate">{placeholder}</span>
            )}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 shrink-0 text-zinc-400">
            {canClear && <span className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-micro ease-decelerate ${
                isOpen ? 'rotate-180 text-violet-400' : 'text-zinc-400'
              }`}
            />
          </div>
        </button>

        {canClear && (
          <button
            type="button"
            onClick={actionClearValue}
            className="absolute right-9 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer p-0.5 rounded transition"
            aria-label="Clear selection"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Dropdown Options Listbox on separate portal layer */}
        <DropdownListbox
          id={id}
          listboxId={listboxId}
          isOpen={isOpen}
          panelRef={panelRef}
          anchorRef={containerRef}
          usePortal={true}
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
                    <span className="shrink-0 text-zinc-400">{option.icon}</span>
                  )}
                  <div className="flex flex-col min-w-0 truncate">
                    <span
                      className={`truncate font-medium ${
                        isSelected ? 'text-violet-300 font-semibold' : 'text-zinc-200'
                      }`}
                    >
                      {option.label}
                    </span>
                    {option.sublabel && (
                      <span className="text-[11px] text-zinc-400 truncate">
                        {option.sublabel}
                      </span>
                    )}
                  </div>
                </div>

                {isSelected && (
                  <Check className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                )}
              </DropdownOptionItem>
            );
          })}
        </DropdownListbox>
      </div>
    </FormFieldWrapper>
  );
}
