import React from 'react';
import { SelectableItemVariant, SelectableItemRole } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface SelectableItemProps {
  key?: React.Key;
  ref?: React.Ref<HTMLButtonElement>;
  /** Optional DOM element ID. */
  id?: string;
  /** Whether the item is currently in the active/selected state. */
  isSelected: boolean;
  /** Click handler invoked when the user activates the item. */
  onClick: () => void;
  /** Layout geometry (`CARD` vertical stack, `TILE` horizontal row, `CHIP` compact pill). */
  variant?: SelectableItemVariant;
  /** Disables interaction and reduces opacity. */
  disabled?: boolean;
  /** Optional leading or top icon node. */
  icon?: React.ReactNode;
  /** Primary item label. */
  label: React.ReactNode;
  /** Optional secondary description rendered in `CARD` and `TILE` variants. */
  sublabel?: React.ReactNode;
  /** Optional trailing status badge. */
  badge?: React.ReactNode;
  /** Optional custom Tailwind classes overriding the selected border/background accent. */
  accentColor?: string;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Optional extra child content appended inside the button. */
  children?: React.ReactNode;
  /** Optional hover tooltip text. */
  title?: string;
  /** Roving `tabIndex` value (`0` for active focus stop, `-1` for arrow-key stops). */
  tabIndex?: number;
  /** WAI-ARIA role (`RADIO`, `CHECKBOX`, `TAB`, or `BUTTON`) controlling `aria-checked`/`aria-selected`/`aria-pressed`. */
  role?: SelectableItemRole;
  /** Explicit accessible label when `label` is non-textual. */
  'aria-label'?: string;
  /** Optional keyboard handler for roving arrow-key navigation. */
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}

/**
 * Interactive selection primitive supporting `CARD`, `TILE`, and `CHIP` geometries
 * across `radio`, `checkbox`, `tab`, or `button` ARIA roles.
 */
export function SelectableItem({
  ref,
  id,
  isSelected,
  onClick,
  variant = SelectableItemVariant.CARD,
  disabled = false,
  icon,
  label,
  sublabel,
  badge,
  accentColor,
  className = '',
  children,
  title,
  tabIndex,
  role,
  'aria-label': ariaLabel,
  onKeyDown,
}: SelectableItemProps): React.ReactElement {
    const disabledClasses = disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer';

    const itemRole = role || (variant === SelectableItemVariant.CHIP ? SelectableItemRole.CHECKBOX : SelectableItemRole.RADIO);
    const isButton = itemRole === SelectableItemRole.BUTTON;
    const isTab = itemRole === SelectableItemRole.TAB;
    const ariaStateProps = isButton
      ? { 'aria-pressed': isSelected }
      : isTab
      ? { 'aria-selected': isSelected }
      : { 'aria-checked': isSelected };

    // 1. Chip variant: compact inline pill/tag (vibes, filter tags)
    if (variant === SelectableItemVariant.CHIP) {
      return (
        <button
          {...ariaStateProps}
          ref={ref}
          id={id}
          type="button"
          role={itemRole}
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          disabled={disabled}
          onClick={onClick}
          onKeyDown={onKeyDown}
          title={title}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-compact border px-2.5 py-1 text-body-small font-medium transition select-none focus-ring',
            disabledClasses,
            isSelected
              ? accentColor || 'border-transparent bg-accent-fill text-white shadow-sm shadow-accent-fill/25 font-semibold'
              : 'border-line-default bg-surface-secondary text-content-muted hover:border-line-strong hover:text-content-secondary',
            className
          )}
        >
          {icon && <span className="shrink-0">{icon}</span>}
          <span>{label}</span>
          {badge && <span className="shrink-0">{badge}</span>}
          {children}
        </button>
      );
    }

    // 2. Tile variant: horizontal full/half block (frequencies, binary modes)
    if (variant === SelectableItemVariant.TILE) {
      return (
        <button
          {...ariaStateProps}
          ref={ref}
          id={id}
          type="button"
          role={itemRole}
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          disabled={disabled}
          onClick={onClick}
          onKeyDown={onKeyDown}
          title={title}
          className={cn(
            'flex items-center justify-between rounded-control p-2.5 border font-medium text-body-small transition select-none focus-ring',
            disabledClasses,
            isSelected
              ? accentColor || 'border-line-focus bg-accent-surface text-accent-content ring-1 ring-accent-line'
              : 'border-line-default bg-surface-secondary text-content-muted hover:border-line-strong hover:text-content-secondary',
            className
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0">{icon}</span>}
            <div className="text-left min-w-0">
              <span className="block font-semibold truncate text-content-primary">{label}</span>
              {sublabel && <span className="block text-caption mt-0.5">{sublabel}</span>}
            </div>
          </div>
          {badge && <span className="shrink-0">{badge}</span>}
          {children}
        </button>
      );
    }

    // 3. Card variant (default): vertical stacked block with icon on top (categories, check-in times)
    return (
      <button
        {...ariaStateProps}
        ref={ref}
        id={id}
        type="button"
        role={itemRole}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
        title={title}
        className={cn(
          'flex flex-col items-center justify-center rounded-control p-2 sm:p-2.5 text-center border transition select-none focus-ring',
          disabledClasses,
          isSelected
            ? accentColor || 'border-line-focus bg-accent-surface text-content-primary ring-2 ring-accent-line font-semibold'
            : 'border-line-subtle bg-surface-secondary text-content-muted hover:border-line-strong hover:text-content-secondary',
          className
        )}
      >
        {icon && <span className="text-subheading sm:text-heading">{icon}</span>}
        <span className="mt-1 text-body-small leading-tight line-clamp-1 font-medium">{label}</span>
        {sublabel && <span className="text-caption mt-0.5">{sublabel}</span>}
        {children}
      </button>
    );
}
