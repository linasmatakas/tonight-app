import React from 'react';

export const RiverwalkManFrame: React.FC = () => {
  return (
    <div className="relative w-full h-full md:aspect-video overflow-hidden rounded-none md:rounded-2xl border-b md:border border-teal-500/20 md:border-teal-500/25 bg-gradient-to-br from-zinc-950 via-teal-950/25 to-zinc-900 shadow-xl group">
      <img
        src="/assets/intro_man_festival.webp"
        alt="Man enjoying an outdoor evening festival with ambient lights and crowd"
        className="w-full h-full object-cover select-none transition-transform duration-700 ease-out group-hover:scale-105"
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
      />

      {/* Subtle bottom gradient & overlay badge */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />
      <div className="absolute bottom-2 left-3 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded md:rounded-md bg-teal-950/80 border border-teal-500/30 text-[10px] font-semibold text-teal-300 backdrop-blur-sm shadow-sm">
          <span>Outdoors • Festival Night</span>
        </span>
      </div>
    </div>
  );
};

