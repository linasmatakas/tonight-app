import React from 'react';
import { SelectableItemVariant, SelectableItemRole } from '#shared/types';

export interface SelectableItemProps {
  key?: React.Key;
  ref?: React.Ref<HTMLButtonElement>;
  id?: string;
  isSelected: boolean;
  onClick: () => void;
  variant?: SelectableItemVariant;
  disabled?: boolean;
  icon?: React.ReactNode;
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  badge?: React.ReactNode;
  accentColor?: string;
  className?: string;
  children?: React.ReactNode;
  title?: string;
  tabIndex?: number;
  role?: SelectableItemRole;
  'aria-label'?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}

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
          ref={ref}
          id={id}
          type="button"
          role={itemRole}
          {...ariaStateProps}
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          disabled={disabled}
          onClick={onClick}
          onKeyDown={onKeyDown}
          title={title}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 ${disabledClasses} ${
            isSelected
              ? accentColor || 'border-transparent bg-violet-600 text-white shadow-sm shadow-violet-600/30 font-semibold'
              : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          } ${className}`}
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
          ref={ref}
          id={id}
          type="button"
          role={itemRole}
          {...ariaStateProps}
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          disabled={disabled}
          onClick={onClick}
          onKeyDown={onKeyDown}
          title={title}
          className={`flex items-center justify-between rounded-xl p-2.5 border font-medium text-xs transition select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 ${disabledClasses} ${
            isSelected
              ? accentColor || 'border-violet-500 bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          } ${className}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0">{icon}</span>}
            <div className="text-left min-w-0">
              <span className="block font-semibold truncate text-zinc-100">{label}</span>
              {sublabel && <span className="block text-[10px] text-zinc-500 mt-0.5">{sublabel}</span>}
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
        ref={ref}
        id={id}
        type="button"
        role={itemRole}
        {...ariaStateProps}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
        title={title}
        className={`flex flex-col items-center justify-center rounded-xl p-2 sm:p-2.5 text-center border transition select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 ${disabledClasses} ${
          isSelected
            ? accentColor || 'border-violet-500 bg-violet-500/15 text-white ring-2 ring-violet-500/30 font-semibold'
            : 'border-zinc-800/80 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
        } ${className}`}
      >
        {icon && <span className="text-base sm:text-lg">{icon}</span>}
        <span className="mt-1 text-[11px] leading-tight line-clamp-1 font-medium">{label}</span>
        {sublabel && <span className="text-[10px] text-zinc-500 mt-0.5">{sublabel}</span>}
        {children}
      </button>
    );
}
