import React, { useState } from 'react';

export const CookingGamerFrame: React.FC = () => {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-zinc-950 via-indigo-950/25 to-zinc-900 shadow-xl group">
      {/* Background glow & placeholder */}
      {!imageLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/60 animate-pulse">
          <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        </div>
      )}

      <img
        src="/assets/intro_boy_home.webp"
        alt="Anime boy preparing food at home kitchen with battlestation gaming setup"
        className={`w-full h-full object-cover select-none transition-transform duration-700 ease-out group-hover:scale-105 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setImageLoaded(true)}
      />

      {/* Subtle bottom gradient & overlay badge */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />
      <div className="absolute bottom-2.5 left-3 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-950/80 border border-indigo-500/30 text-[10px] font-semibold text-indigo-300 backdrop-blur-sm shadow-sm">
          <span>Staying In • Cozy Night & Gaming</span>
        </span>
      </div>
    </div>
  );
};
