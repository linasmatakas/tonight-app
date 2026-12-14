import React, { useCallback } from 'react';
import { Loader2, RotateCcw, X } from 'lucide-react';
import { ButtonSize, ButtonVariant, IconSize, IconTone, type FormFieldControlProps } from '#shared/types';
import { useFormFieldProps, useDropdownListbox } from '#shared/hooks/ui';
import { cn } from '#shared/utils/classNames';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { FormFieldWrapper } from './FormFieldWrapper';
import { DropdownListbox, DropdownOptionItem } from './DropdownListbox';
import { getControlSurfaceClasses } from './controlSurfaceClasses';

export type AutocompleteOption = Record<string, unknown>;

export interface AutocompleteProps<T> extends FormFieldControlProps<string, unknown> {
  ref?: React.Ref<HTMLInputElement>;
  /** Filtered suggestion items rendered inside the portaled listbox menu. */
  options: T[];
  /** Callback fired whenever the user types or clears the search query. */
  onInputChange: (val: string) => void;
  /** Callback fired when the user selects a suggestion item via click or `Enter`. */
  onSelect: (option: T) => void;
  /** Extracts a unique React key for each suggestion item. */
  getKey: (option: T, index: number) => string;
  /** Extracts the plain-text label for a suggestion item. */
  getDisplayValue: (option: T) => string;
  /** Optional custom row renderer for suggestion items in the dropdown listbox. Defaults to plain text `getDisplayValue(option)`. */
  renderOption?: (option: T, isHighlighted: boolean, isSelected: boolean) => React.ReactNode;
  /**
   * Placeholder text shown when the search input is empty.
   * @default 'Search...'
   */
  placeholder?: string;
  /**
   * Shows a trailing loading spinner while remote suggestions are being fetched.
   * @default false
   */
  isLoading?: boolean;
  /** Optional uppercase section heading inside the top of the dropdown menu. */
  headerLabel?: string;
  /** Optional inline lookup error shown inside the dropdown menu without blocking fallback options. */
  searchError?: string;
  /** Optional retry callback paired with `searchError`. */
  onRetrySearch?: () => void;
  /**
   * Message displayed when `options` is empty and `isLoading` is false.
   * @default 'No results found.'
   */
  emptyStateMessage?: React.ReactNode;
  /** Key of the currently selected option for highlighting in the listbox. */
  selectedOptionKey?: string;
  /** Optional leading icon or element inside the input frame. */
  leftElement?: React.ReactNode;
  /** Optional trailing icon or element shown when not loading or clearing. */
  rightElement?: React.ReactNode;
  /** Optional controlled open state for the suggestion listbox. */
  isOpen?: boolean;
  /** Callback fired when the suggestion listbox opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Uses compact height (`h-control-compact`, 32px) for inline toolbars and dense panels. */
  compact?: boolean;
  /** Additional Tailwind utility classes applied to the inner `<input>` element. */
  inputClassName?: string;
  /** Additional Tailwind utility classes applied to the input border container. */
  innerClassName?: string;
}

/**
 * Asynchronous typeahead combobox with portaled suggestion listbox,
 * keyboard navigation, loading spinner, and clearable search query.
 */
export function Autocomplete<T>(props: AutocompleteProps<T>): React.ReactElement {
  const { wrapperProps, controlProps, restProps } = useFormFieldProps(props);
  const {
    ref,
    name,
    options,
    value = '',
    disabled,
    onInputChange,
    onSelect,
    getKey,
    getDisplayValue,
    renderOption,
    required,
    maxLength,
    placeholder = 'Search...',
    isLoading = false,
    headerLabel,
    searchError,
    onRetrySearch,
    emptyStateMessage = 'No results found.',
    selectedOptionKey,
    leftElement,
    rightElement,
    isOpen: externalIsOpen,
    onOpenChange,
    compact = false,
    inputClassName,
    innerClassName,
    className = '',
  } = restProps;

  const { id, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } = controlProps;

  const handleSelectIndex = useCallback(
    (index: number) => {
      if (options[index]) {
        onSelect(options[index]);
      }
    },
    [options, onSelect],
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

  const setContainerRef = useCallback<React.RefCallback<HTMLDivElement>>(
    (el) => {
      containerRef.current = el ?? undefined;
    },
    [containerRef],
  );

  const listboxId = `${id}-listbox`;

  const actionOpenListbox = () => {
    if (!disabled && !isOpen) {
      setIsOpen(true);
    }
  };

  const actionChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
    actionOpenListbox();
  };

  const actionClearInput = () => {
    onInputChange('');
  };

  const actionSelectOption = (option: T) => () => {
    onSelect(option);
    setIsOpen(false);
  };

  const activeDescendantId = isOpen && options.length > 0 ? `${id}-option-${safeHighlightedIndex}` : undefined;

  const renderTrailingControl = (): React.ReactNode => {
    if (isLoading) {
      return (
        <span className={cn('inline-flex items-center justify-center shrink-0', compact ? 'h-6 w-6' : 'h-7 w-7')}>
          <Icon icon={Loader2} size={IconSize.SM} tone={IconTone.ACCENT} spin />
        </span>
      );
    }
    if (isOpen && value) {
      return (
        <button
          type="button"
          onClick={actionClearInput}
          className={cn(
            'inline-flex items-center justify-center rounded-compact text-content-muted hover:text-content-secondary hover:bg-surface-tertiary cursor-pointer transition shrink-0',
            compact ? 'h-6 w-6' : 'h-7 w-7',
          )}
          aria-label="Clear search input"
        >
          <Icon icon={X} size={IconSize.SM} />
        </button>
      );
    }
    if (rightElement) {
      return <span className="inline-flex items-center justify-center shrink-0">{rightElement}</span>;
    }
    return undefined;
  };

  return (
    <FormFieldWrapper {...wrapperProps}>
      <div ref={setContainerRef} className={cn('relative w-full', className)}>
        <div
          className={cn(
            getControlSurfaceClasses({
              hasError: wrapperProps.hasError,
              isActive: isOpen,
              disabled,
              compact,
              interactiveHover: true,
            }),
            wrapperProps.hasError
              ? 'has-[input:focus-visible]:border-danger-fill has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-danger-line'
              : !isOpen && 'has-[input:focus]:border-line-focus has-[input:focus]:focus-ring-active',
            'flex items-center gap-1.5 px-control-x shadow-sm',
            disabled && 'pointer-events-none',
            innerClassName,
          )}
        >
          {leftElement && <span className="inline-flex items-center justify-center shrink-0">{leftElement}</span>}

          <input
            {...controlProps}
            ref={ref}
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
            onFocus={actionOpenListbox}
            onClick={actionOpenListbox}
            onChange={actionChangeInput}
            onKeyDown={listenKeyDown}
            placeholder={placeholder}
            className={cn(
              'h-full w-full min-w-0 flex-1 bg-transparent py-0 text-body-small text-content-primary placeholder:text-content-placeholder focus:outline-none truncate',
              inputClassName,
            )}
          />

          {renderTrailingControl()}
        </div>

        <DropdownListbox
          id={id}
          listboxId={listboxId}
          isOpen={isOpen}
          panelRef={panelRef}
          anchorRef={containerRef}
          ariaLabel={ariaLabel || (wrapperProps.label ? `${wrapperProps.label} suggestions` : 'Suggestions')}
          ariaLabelledBy={ariaLabelledBy || (!ariaLabel && wrapperProps.label ? wrapperProps.labelId : undefined)}
          headerLabel={headerLabel}
          statusBanner={
            searchError ? (
              <div className="mb-1 flex items-center justify-between gap-2 rounded-compact border border-warning-line bg-warning-surface px-2.5 py-1.5 text-body-small text-warning-content">
                <span className="min-w-0 truncate">{searchError}</span>
                {onRetrySearch && (
                  <Button
                    type="button"
                    variant={ButtonVariant.SECONDARY}
                    size={ButtonSize.XS}
                    compact
                    isLoading={isLoading}
                    leftIcon={<Icon icon={RotateCcw} size={IconSize.XS} />}
                    onClick={onRetrySearch}
                    className="shrink-0"
                  >
                    Retry
                  </Button>
                )}
              </div>
            ) : undefined
          }
          emptyStateMessage={!isLoading ? emptyStateMessage : undefined}
        >
          {options.map((option, idx) => {
            const itemKey = getKey(option, idx);
            const isSelected = selectedOptionKey !== undefined && selectedOptionKey === itemKey;
            const isHighlighted = idx === highlightedIndex;

            const optionContent = renderOption ? (
              renderOption(option, isHighlighted, isSelected)
            ) : (
              <span className="truncate">{getDisplayValue(option)}</span>
            );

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
                {optionContent}
              </DropdownOptionItem>
            );
          })}
        </DropdownListbox>
      </div>
    </FormFieldWrapper>
  );
}
