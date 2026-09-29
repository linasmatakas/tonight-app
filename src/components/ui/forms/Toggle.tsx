import React from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { Label } from './Label';

export interface ToggleProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  activeText?: string;
  inactiveText?: string;
  className?: string;
}

export const Toggle: React.FC<ToggleProps> = ({
  id,
  checked,
  onChange,
  label,
  description,
  activeText = 'ON',
  inactiveText = 'OFF',
  className = '',
}) => {
  const actionToggle = () => {
    onChange(!checked);
  };

  return (
    <div className={`rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-3.5 flex items-center justify-between gap-3 ${className}`}>
      <div>
        <Label htmlFor={id} variant="default" className="block">
          {label}
        </Label>
        {description && (
          <p className="text-[11px] text-zinc-400 mt-0.5">{description}</p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={actionToggle}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition shrink-0 ${
          checked
            ? 'border-indigo-500/50 bg-indigo-600/20 text-indigo-300'
            : 'border-zinc-700 bg-zinc-800 text-zinc-400'
        }`}
      >
        {checked ? (
          <>
            <ToggleRight className="h-4 w-4 text-indigo-400" />
            <span>{activeText}</span>
          </>
        ) : (
          <>
            <ToggleLeft className="h-4 w-4 text-zinc-500" />
            <span>{inactiveText}</span>
          </>
        )}
      </button>
    </div>
  );
};

export type ToggleSwitchProps = ToggleProps;
export const ToggleSwitch = Toggle;
