import React from 'react';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
  id?: string;
}

const sizeStyles = {
  xs: {
    container: 'p-0.5 rounded-lg text-[11px]',
    item: 'py-1 px-2 gap-1 rounded-md',
  },
  sm: {
    container: 'p-1 rounded-xl text-xs',
    item: 'py-1.5 px-3 gap-1.5 rounded-lg font-medium',
  },
  md: {
    container: 'p-1.5 rounded-xl text-xs sm:text-sm',
    item: 'py-2 px-3.5 gap-2 rounded-lg font-semibold',
  },
  lg: {
    container: 'p-1.5 rounded-2xl text-sm sm:text-base',
    item: 'py-2.5 px-4 gap-2 rounded-xl font-bold',
  },
};

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = 'sm',
  fullWidth = false,
  className = '',
  id,
}: SegmentedControlProps<T>) {
  const styles = sizeStyles[size];

  const actionSelectOption = (optionValue: T) => () => {
    onChange(optionValue);
  };

  return (
    <div
      id={id}
      role="tablist"
      className={`${
        fullWidth ? 'w-full grid' : 'inline-flex items-center'
      } bg-zinc-900/90 border border-zinc-800 backdrop-blur-sm select-none ${
        styles.container
      } ${className}`}
      style={fullWidth ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={option.disabled}
            onClick={actionSelectOption(option.value)}
            className={`relative flex items-center justify-center transition-all ${
              styles.item
            } ${
              isSelected
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
            } ${option.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {option.icon && <span className="shrink-0 inline-flex items-center">{option.icon}</span>}
            <span className="truncate">{option.label}</span>
            {option.badge && <span className="shrink-0">{option.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
