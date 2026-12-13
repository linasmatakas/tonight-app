import React from 'react';
import { DotSize, DotTone } from '#shared/types';
import { Dot } from '#shared/ui';

export interface MapAreaBadgeProps {
  label: string;
  tone?: DotTone;
  pulse?: boolean;
}

/**
 * Shared top-left map overlay pill displaying the active city or worldwide area label.
 */
export function MapAreaBadge({ label, tone = DotTone.SUCCESS, pulse = false }: MapAreaBadgeProps): React.ReactElement {
  return (
    <div className="pointer-events-none absolute top-control-x left-control-x z-10 bg-surface-secondary/90 backdrop-blur-md px-2.5 py-1 rounded-compact border border-line-strong text-micro text-content-primary flex items-center gap-1.5 shadow-md max-w-[76%] truncate">
      <Dot size={DotSize.SM} tone={tone} pulse={pulse} />
      <span className="truncate">{label}</span>
    </div>
  );
}
