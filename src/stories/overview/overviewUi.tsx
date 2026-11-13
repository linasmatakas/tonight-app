import React from 'react';
import { AlertTriangle } from 'lucide-react';

export interface OverviewAlertBannerProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared danger/violation alert strip across Overview dashboards.
 */
export const OverviewAlertBanner: React.FC<OverviewAlertBannerProps> = ({
  title,
  children,
  className = '',
}) => (
  <div
    className={`flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-950/35 px-3 py-2 text-xs text-rose-200 ${className}`.trim()}
  >
    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
    <div className="min-w-0">
      {title ? <p className="font-medium text-rose-100">{title}</p> : undefined}
      {children}
    </div>
  </div>
);

export interface OverviewFilterButtonProps {
  active: boolean;
  disabled?: boolean;
  title?: string;
  activeClassName?: string;
  onClick: () => void;
  children: React.ReactNode;
}

/**
 * Shared toggle button used in Overview toolbars.
 */
export const OverviewFilterButton: React.FC<OverviewFilterButtonProps> = ({
  active,
  disabled = false,
  title,
  activeClassName = 'border-zinc-500 bg-zinc-800 text-white',
  onClick,
  children,
}) => (
  <button
    type="button"
    disabled={disabled}
    title={title}
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap ${
      active
        ? activeClassName
        : 'border-zinc-800 bg-zinc-950 text-zinc-400'
    } ${
      disabled
        ? 'cursor-not-allowed'
        : 'cursor-pointer hover:border-zinc-700 hover:text-zinc-200'
    }`}
  >
    {children}
  </button>
);

/**
 * Discovers public capitalized React component exports from a UI barrel module.
 */
export function discoverPublicUiPrimitives(
  barrel: Record<string, unknown>
): string[] {
  return Object.entries(barrel)
    .filter(([name, exportedValue]) => {
      const isComponent =
        typeof exportedValue === 'function' ||
        (typeof exportedValue === 'object' &&
          exportedValue !== undefined &&
          '$$typeof' in (exportedValue as Record<string, unknown>));
      return isComponent && /^[A-Z]/.test(name);
    })
    .map(([name]) => name);
}
