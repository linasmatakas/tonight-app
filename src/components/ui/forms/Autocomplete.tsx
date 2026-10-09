import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Loader2, X } from 'lucide-react';
import { Label } from './Label';
import { FormFieldWrapper } from './FormFieldWrapper';
import { BaseFormFieldProps, useFormFieldProps } from './types';
import { LabelVariant, LabelSize, LabelAsTag } from '#shared/types';

export type AutocompleteOption = Record<string, unknown>;

export interface AutocompleteProps<T> extends BaseFormFieldProps {
  ref?: React.Ref<HTMLInputElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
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
  const { wrapperProps, controlProps, fieldA11y, restProps } = useFormFieldProps(props);
  const {
    ref,
    options,
    value,
    onInputChange,
    onSelect,
    getKey,
    getDisplayValue: _getDisplayValue,
    renderOption,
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
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = restProps;

  const {
    id,
    disabled,
    required,
    className,
  } = controlProps;

  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;

  const listboxId = `${id}-listbox`;

  const setIsOpen = useCallback(
    (open: boolean) => {
      if (onOpenChange) {
        onOpenChange(open);
      } else {
        setInternalIsOpen(open);
      }
    },
    [onOpenChange]
  );

  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | undefined>(undefined);
  const itemRefs = useRef<(HTMLButtonElement | undefined)[]>([]);

  // Reset highlighted index when options change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [options]);

  const safeHighlightedIndex =
    options.length > 0
      ? Math.min(Math.max(0, highlightedIndex), options.length - 1)
      : 0;

  // Handle click outside container
  useEffect(() => {
    const listenClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', listenClickOutside);
    return () => {
      document.removeEventListener('mousedown', listenClickOutside);
    };
  }, [setIsOpen]);

  // Automatically scroll highlighted option into view
  useEffect(() => {
    if (isOpen && itemRefs.current[safeHighlightedIndex]) {
      itemRefs.current[safeHighlightedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'auto',
      });
    }
  }, [safeHighlightedIndex, isOpen]);

  const listenKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) {
      return;
    }

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (options.length > 0 ? (prev < options.length - 1 ? prev + 1 : 0) : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (options.length > 0 ? (prev > 0 ? prev - 1 : options.length - 1) : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (options[safeHighlightedIndex]) {
          onSelect(options[safeHighlightedIndex]);
          setIsOpen(false);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        e.currentTarget.blur();
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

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

  const actionHoverOption = (idx: number) => () => {
    setHighlightedIndex(idx);
  };

  const activeDescendantId =
    isOpen && options.length > 0
      ? `${id}-option-${safeHighlightedIndex}`
      : undefined;

  return (
    <FormFieldWrapper {...wrapperProps} fieldA11y={fieldA11y}>
      <div ref={containerRef} className={`relative w-full ${className}`}>
        <div
          className={`flex items-center gap-1.5 rounded-xl border bg-zinc-900/90 px-3.5 py-2.5 text-xs transition shadow-sm w-full min-w-0 ${
            fieldA11y.hasError
              ? 'border-rose-500/80 bg-rose-950/20'
              : isOpen
              ? 'border-violet-500 ring-2 ring-violet-500/20 bg-zinc-900'
              : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850'
          } ${disabled ? 'opacity-50 pointer-events-none' : ''} ${innerClassName || ''}`}
        >
          {leftElement}

          <input
            id={id}
            ref={ref}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-activedescendant={activeDescendantId}
            aria-autocomplete="list"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-invalid={fieldA11y.hasError ? true : undefined}
            aria-describedby={fieldA11y.ariaDescribedBy}
            disabled={disabled}
            required={required}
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

        {isOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel || (wrapperProps.label ? `${wrapperProps.label} suggestions` : 'Suggestions')}
            aria-labelledby={ariaLabelledBy || (!ariaLabel && wrapperProps.label ? fieldA11y.labelId : undefined)}
            className="absolute top-full left-0 right-0 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950/95 p-1.5 shadow-2xl backdrop-blur-md z-50 animate-in fade-in slide-in-from-top-2 duration-150 w-full"
          >
            {headerLabel && (
              <Label
                as={LabelAsTag.DIV}
                variant={LabelVariant.UPPERCASE_SUBTLE}
                size={LabelSize.TWO_XS}
                className="px-2.5 py-1.5 border-b border-zinc-800/80 mb-1"
              >
                <span>{headerLabel}</span>
              </Label>
            )}

            {options.length === 0 && !isLoading ? (
              <div className="p-3 text-center text-xs text-zinc-400">{emptyStateMessage}</div>
            ) : (
              options.map((option, idx) => {
                const itemKey = getKey(option, idx);
                const isSelected = selectedOptionKey !== undefined && selectedOptionKey === itemKey;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={itemKey}
                    id={`${id}-option-${idx}`}
                    ref={(el) => {
                      itemRefs.current[idx] = el || undefined;
                    }}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onClick={actionSelectOption(option)}
                    onMouseEnter={actionHoverOption(idx)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left cursor-pointer transition ${
                      isHighlighted
                        ? 'bg-violet-600/20 text-white border border-violet-500/30'
                        : isSelected
                        ? 'bg-zinc-900 text-violet-300'
                        : 'text-zinc-300 hover:bg-zinc-900/60'
                    }`}
                  >
                    {renderOption(option, isHighlighted, isSelected)}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}
