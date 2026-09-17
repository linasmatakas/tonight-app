import React from 'react';

export const CityGirlFrame: React.FC = () => {
  return (
    <div className="relative w-full h-full md:aspect-video overflow-hidden rounded-none md:rounded-2xl border-b md:border border-amber-500/20 md:border-amber-500/25 bg-gradient-to-br from-zinc-950 via-amber-950/20 to-zinc-900 shadow-xl group">
      <img
        src="/assets/intro_girl_exploring.webp"
        alt="Anime girl exploring European coastal town at sunset"
        className="w-full h-full object-cover select-none transition-transform duration-700 ease-out group-hover:scale-105"
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
      />

      {/* Subtle bottom gradient & overlay badge */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />
      <div className="absolute bottom-2 left-3 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded md:rounded-md bg-amber-950/80 border border-amber-500/30 text-[10px] font-semibold text-amber-300 backdrop-blur-sm shadow-sm">
          <span>Exploring • Sunset Wanderer</span>
        </span>
      </div>
    </div>
  );
};
