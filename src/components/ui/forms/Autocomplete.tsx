import React, { useCallback } from 'react';
import { Loader2, X } from 'lucide-react';
import { type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
import { FormFieldWrapper } from './FormFieldWrapper';
import { useDropdownListbox, DropdownListbox, DropdownOptionItem } from './dropdown';

export type AutocompleteOption = Record<string, unknown>;

export interface AutocompleteProps<T> extends FormFieldControlProps<string, unknown> {
  ref?: React.Ref<HTMLInputElement>;
  options: T[];
  value: string;
  onInputChange: (val: string) => void;
  onSelect: (option: T) => void;
  getKey: (option: T, index: number) => string;
  getDisplayValue: (option: T) => string;
  renderOption: (option: T, isHighlighted: boolean, isSelected: boolean) => React.ReactNode;
  placeholder?: string;
  isLoading?: boolean;
  /** Section header inside the dropdown menu */
  headerLabel?: string;
  emptyStateMessage?: React.ReactNode;
  selectedOptionKey?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  inputClassName?: string;
  innerClassName?: string;
}

export function Autocomplete<T>(props: AutocompleteProps<T>): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps(props);
  const {
    ref,
    name,
    options,
    value,
    disabled,
    onInputChange,
    onSelect,
    getKey,
    getDisplayValue: _getDisplayValue,
    renderOption,
    required,
    maxLength,
    placeholder = 'Search...',
    isLoading = false,
    headerLabel,
    emptyStateMessage = 'No results found.',
    selectedOptionKey,
    leftElement,
    rightElement,
    isOpen: externalIsOpen,
    onOpenChange,
    inputClassName,
    innerClassName,
    className = '',
  } = restProps;

  const {
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = controlProps;

  const handleSelectIndex = useCallback(
    (index: number) => {
      if (options[index]) {
        onSelect(options[index]);
      }
    },
    [options, onSelect]
  );

  const {
    isOpen,
    setIsOpen,
    highlightedIndex,
    safeHighlightedIndex,
    containerRef,
    panelRef,
    itemRefs,
    listenKeyDown,
    actionHoverIndex,
  } = useDropdownListbox({
    optionsCount: options.length,
    isOpen: externalIsOpen,
    onOpenChange,
    onSelectIndex: handleSelectIndex,
    disabled,
    closeOnSelect: true,
    selectOnSpace: false,
  });

  const listboxId = `${id}-listbox`;

  const actionFocusInput = () => {
    if (!disabled) {
      setIsOpen(true);
    }
  };

  const actionChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
    if (!isOpen && !disabled) {
      setIsOpen(true);
    }
  };

  const actionClearInput = () => {
    onInputChange('');
  };

  const actionSelectOption = (option: T) => () => {
    onSelect(option);
    setIsOpen(false);
  };

  const activeDescendantId =
    isOpen && options.length > 0
      ? `${id}-option-${safeHighlightedIndex}`
      : undefined;

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div ref={containerRef} className={`relative w-full ${className}`}>
        <div
          className={`flex items-center gap-1.5 rounded-xl border bg-zinc-900/90 px-3.5 py-2.5 text-xs transition shadow-sm w-full min-w-0 ${
            wrapperProps.hasError
              ? 'border-rose-500/80 bg-rose-950/20'
              : isOpen
              ? 'border-violet-500 ring-2 ring-violet-500/20 bg-zinc-900'
              : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850'
          } ${disabled ? 'opacity-50 pointer-events-none' : ''} ${innerClassName || ''}`}
        >
          {leftElement}

          <input
            ref={ref}
            {...controlProps}
            name={name}
            disabled={disabled}
            required={required}
            maxLength={maxLength}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-activedescendant={activeDescendantId}
            aria-autocomplete="list"
            value={value}
            onFocus={actionFocusInput}
            onChange={actionChangeInput}
            onKeyDown={listenKeyDown}
            placeholder={placeholder}
            className={`w-full min-w-0 flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none truncate ${
              inputClassName || 'text-xs'
            }`}
          />

          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 text-violet-400 animate-spin shrink-0" />
          ) : isOpen && value ? (
            <button
              type="button"
              onClick={actionClearInput}
              className="text-zinc-500 hover:text-zinc-300 cursor-pointer transition shrink-0"
              aria-label="Clear search input"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            rightElement
          )}
        </div>

        <DropdownListbox
          id={id}
          listboxId={listboxId}
          isOpen={isOpen}
          panelRef={panelRef}
          anchorRef={containerRef}
          usePortal={true}
          ariaLabel={ariaLabel || (wrapperProps.label ? `${wrapperProps.label} suggestions` : 'Suggestions')}
          ariaLabelledBy={ariaLabelledBy || (!ariaLabel && wrapperProps.label ? wrapperProps.labelId : undefined)}
          headerLabel={headerLabel}
          emptyStateMessage={!isLoading ? emptyStateMessage : undefined}
        >
          {options.map((option, idx) => {
            const itemKey = getKey(option, idx);
            const isSelected = selectedOptionKey !== undefined && selectedOptionKey === itemKey;
            const isHighlighted = idx === highlightedIndex;

            return (
              <DropdownOptionItem
                key={itemKey}
                id={`${id}-option-${idx}`}
                itemRef={(el) => {
                  itemRefs.current[idx] = el;
                }}
                isSelected={isSelected}
                isHighlighted={isHighlighted}
                onClick={actionSelectOption(option)}
                onMouseEnter={actionHoverIndex(idx)}
              >
                {renderOption(option, isHighlighted, isSelected)}
              </DropdownOptionItem>
            );
          })}
        </DropdownListbox>
      </div>
    </FormFieldWrapper>
  );
}
