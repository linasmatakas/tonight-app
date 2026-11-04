import React from 'react';

export interface VenueMapCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | undefined>;
  city: string;
  query: string;
  isReverseGeocoding: boolean;
  showScrollZoomHint: boolean;
}

export function VenueMapCanvas({
  containerRef,
  city,
  query,
  isReverseGeocoding,
  showScrollZoomHint,
}: VenueMapCanvasProps) {
  return (
    <div className="relative rounded-xl border border-zinc-800 overflow-hidden bg-zinc-950">
      <div ref={containerRef} className="w-full h-44 sm:h-48 z-0" />

      {/* Map Header / Location Indicator Badge */}
      <div className="absolute top-2 left-2 z-10 bg-zinc-900/90 backdrop-blur-md px-2.5 py-1 rounded-lg border border-zinc-700/80 text-[11px] text-zinc-200 flex items-center gap-1.5 shadow-md max-w-[80%] truncate">
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            isReverseGeocoding ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'
          }`}
        />
        <span className="truncate">
          {isReverseGeocoding
            ? 'Finding street address...'
            : query
            ? `${query} (${city})`
            : `Click map to pin a spot in ${city}`}
        </span>
      </div>

      {/* Zoom hint overlay when scrolling without Shift */}
      <div
        className={`absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-black/50 backdrop-blur-[1px] transition-opacity duration-panel ease-decelerate ${
          showScrollZoomHint ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="bg-zinc-900/95 border border-zinc-700 text-zinc-100 px-3.5 py-1.5 rounded-xl text-xs font-medium shadow-2xl flex items-center gap-2">
          <span>
            Use <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-600 text-[11px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom
          </span>
        </div>
      </div>

      {/* Tip helper overlay */}
      <div className="absolute bottom-2 left-2 z-10 bg-black/75 px-2.5 py-1 rounded text-[10px] text-zinc-300 pointer-events-none flex items-center gap-2">
        <span>Click to drop pin</span>
        <span className="text-zinc-600">•</span>
        <span className="text-zinc-400">
          Hold <kbd className="px-1 py-0.2 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-mono text-amber-300">⇧ Shift</kbd> + scroll to zoom
        </span>
      </div>
    </div>
  );
};
