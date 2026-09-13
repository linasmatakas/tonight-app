import React from 'react';

export const CyberpunkBarFrame: React.FC = () => {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border border-fuchsia-500/20 bg-gradient-to-br from-zinc-950 via-fuchsia-950/25 to-zinc-900 shadow-xl group">
      {/* Heavy Anime Style SVG Illustration */}
      <svg
        viewBox="0 0 500 360"
        className="w-full h-full object-cover select-none"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cyberSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1a0628" />
            <stop offset="50%" stopColor="#0d0822" />
            <stop offset="100%" stopColor="#05030e" />
          </linearGradient>

          <linearGradient id="neonBarEdge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="50%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>

          <radialGradient id="cocktailGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.85" />
            <stop offset="40%" stopColor="#ec4899" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#831843" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="holoGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e879f9" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
          </radialGradient>

          {/* Pretty Anime Cyber Girl Eye Gradient */}
          <linearGradient id="cyberGirlIris" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#701a75" />
            <stop offset="45%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>

          {/* Pretty Anime Hair Gradient */}
          <linearGradient id="cyberHairGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18181b" />
            <stop offset="60%" stopColor="#2e1065" />
            <stop offset="100%" stopColor="#4a044e" />
          </linearGradient>
        </defs>

        {/* 1. Cyberpunk Bar Background */}
        <rect width="500" height="360" fill="url(#cyberSky)" />

        {/* Ambient Neon Haze Blooms */}
        <circle cx="380" cy="70" r="100" fill="url(#holoGlow)" />
        <ellipse cx="120" cy="180" rx="90" ry="60" fill="#06b6d4" opacity="0.1" />

        {/* Subtle Geometric Cyber Grid on Back Wall */}
        <path
          d="M 0,70 L 500,70 M 0,130 L 500,130 M 0,190 L 500,190"
          stroke="#4a044e"
          strokeWidth="1.2"
          opacity="0.35"
        />
        <path
          d="M 80,0 L 80,220 M 160,0 L 160,220 M 240,0 L 240,220 M 320,0 L 320,220 M 400,0 L 400,220"
          stroke="#4a044e"
          strokeWidth="1.2"
          opacity="0.35"
        />

        {/* 2. Glowing Holographic Neon Emblems (NO TEXT, PURE ARTISTIC SYMBOLS) */}
        {/* Holographic Geometric Crest (Upper Center-Right) */}
        <g transform="translate(340, 20)">
          {/* Outer glowing diamond */}
          <polygon points="40,0 80,25 40,50 0,25" fill="none" stroke="#e879f9" strokeWidth="2" opacity="0.85" />
          <polygon points="40,6 70,25 40,44 10,25" fill="none" stroke="#06b6d4" strokeWidth="1.5" opacity="0.75" />
          {/* Inner cyber cocktail motif */}
          <path d="M 30,16 L 50,16 L 40,32 L 40,42 M 35,42 L 45,42" stroke="#f43f5e" strokeWidth="2" fill="none" />
          <circle cx="40" cy="22" r="2.5" fill="#22d3ee" />
        </g>

        {/* Holographic floating particle sparkles */}
        <polygon points="260,35 262,40 267,42 262,44 260,49 258,44 253,42 258,40" fill="#22d3ee" opacity="0.8" />
        <polygon points="440,55 442,60 447,62 442,64 440,69 438,64 433,62 438,60" fill="#f43f5e" opacity="0.8" />
        <polygon points="210,65 211,68 214,69 211,70 210,73 209,70 206,69 209,68" fill="#e879f9" opacity="0.7" />

        {/* 3. Glowing Back-Bar Shelves with Cyber Glass Bottles */}
        {/* Top Shelf */}
        <rect x="30" y="65" width="440" height="5" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1" />
        {/* Glowing bottles */}
        <rect x="50" y="36" width="12" height="29" rx="2" fill="#06b6d4" opacity="0.9" />
        <rect x="53" y="30" width="6" height="6" fill="#e0f2fe" />
        <rect x="70" y="32" width="14" height="33" rx="3" fill="#ec4899" opacity="0.95" />
        <rect x="92" y="38" width="11" height="27" rx="2" fill="#a855f7" opacity="0.85" />
        <rect x="110" y="34" width="13" height="31" rx="2" fill="#22c55e" opacity="0.9" />
        <rect x="130" y="40" width="10" height="25" rx="2" fill="#facc15" opacity="0.85" />
        <rect x="150" y="32" width="15" height="33" rx="3" fill="#06b6d4" opacity="0.9" />

        {/* Bottom Shelf */}
        <rect x="30" y="120" width="440" height="5" fill="#1e1b4b" stroke="#a855f7" strokeWidth="1" />
        <rect x="45" y="94" width="16" height="26" rx="3" fill="#f43f5e" opacity="0.9" />
        <rect x="70" y="88" width="12" height="32" rx="2" fill="#38bdf8" opacity="0.85" />
        <rect x="90" y="92" width="14" height="28" rx="2" fill="#e879f9" opacity="0.95" />
        <rect x="112" y="86" width="18" height="34" rx="3" fill="#3b82f6" opacity="0.85" />
        <rect x="390" y="90" width="13" height="30" rx="2" fill="#22d3ee" opacity="0.9" />
        <rect x="412" y="86" width="15" height="34" rx="3" fill="#f43f5e" opacity="0.95" />
        <rect x="435" y="94" width="14" height="26" rx="2" fill="#a855f7" opacity="0.85" />

        {/* 4. Polished Obsidian Cyberpunk Bar Counter */}
        <polygon points="0,215 500,215 500,360 0,360" fill="#090514" stroke="#2e1065" strokeWidth="2" />
        {/* Glowing LED Neon Lip */}
        <rect x="0" y="213" width="500" height="5" fill="url(#neonBarEdge)" />
        <line x1="0" y1="225" x2="500" y2="225" stroke="#d946ef" strokeWidth="1.5" opacity="0.5" />
        {/* Neon light reflections on polished bar top */}
        <ellipse cx="250" cy="235" rx="140" ry="8" fill="#d946ef" opacity="0.12" />
        <ellipse cx="380" cy="245" rx="50" ry="6" fill="#06b6d4" opacity="0.15" />

        {/* Barstool Base & Chrome Stem */}
        <ellipse cx="210" cy="345" rx="36" ry="10" fill="#1e1b4b" stroke="#6366f1" strokeWidth="2" />
        <line x1="210" y1="275" x2="210" y2="345" stroke="#334155" strokeWidth="5" />

        {/* 5. Glowing Synthwave Cocktail Glass */}
        <g transform="translate(300, 195)">
          <ellipse cx="0" cy="20" rx="32" ry="14" fill="url(#cocktailGlow)" />
          {/* Glass Stem */}
          <line x1="0" y1="12" x2="0" y2="30" stroke="#bae6fd" strokeWidth="2.5" />
          <ellipse cx="0" cy="30" rx="14" ry="4" fill="#38bdf8" opacity="0.6" stroke="#bae6fd" strokeWidth="1.5" />
          {/* Glass Bowl */}
          <path d="M -18,0 Q 0,22 18,0 Z" fill="#ec4899" stroke="#bae6fd" strokeWidth="2" />
          <ellipse cx="0" cy="0" rx="18" ry="4" fill="#f43f5e" stroke="#bae6fd" strokeWidth="1.2" />
          {/* Glowing neon cocktail skewer */}
          <line x1="-12" y1="-8" x2="14" y2="10" stroke="#facc15" strokeWidth="2" />
          <circle cx="1" cy="0" r="3" fill="#22c55e" />
          {/* Tiny sparkling bubbles in drink */}
          <circle cx="-5" cy="8" r="1" fill="#ffffff" opacity="0.8" />
          <circle cx="6" cy="12" r="1.2" fill="#ffffff" opacity="0.8" />
        </g>

        {/* 6. MAIN CHARACTER: PRETTY CYBERPUNK ANIME WOMAN (Bishoujo Heroine) */}
        <g id="pretty-cyberpunk-woman" transform="translate(140, 85)">
          {/* Body Shadow */}
          <ellipse cx="65" cy="240" rx="42" ry="10" fill="#04020a" opacity="0.8" />

          {/* Chic Cyberpunk Cropped Jacket (Obsidian Leather with Magenta/Cyan Neon Piping) */}
          <path
            d="M 32,95 Q 65,90 98,95 L 108,185 Q 65,190 22,185 Z"
            fill="#120c1f"
            stroke="#05030a"
            strokeWidth="2.5"
          />

          {/* Electric Neon Piping & Lapels on Jacket */}
          <path d="M 40,95 L 28,135 L 52,165 L 60,95 Z" fill="#701a75" stroke="#e879f9" strokeWidth="1.8" />
          <path d="M 90,95 L 102,135 L 78,165 L 70,95 Z" fill="#701a75" stroke="#e879f9" strokeWidth="1.8" />

          {/* Inner Teal Corset / Top */}
          <polygon points="56,115 74,115 65,150" fill="#06b6d4" stroke="#0891b2" strokeWidth="1.2" />

          {/* Chic Cyber Choker with Glowing Cyan Diamond Pendant */}
          <rect x="58" y="74" width="14" height="4" rx="1" fill="#09090b" stroke="#e879f9" strokeWidth="0.8" />
          <polygon points="65,77 68,80 65,83 62,80" fill="#22d3ee" />

          {/* Left Arm: Resting gracefully on the bar counter beside the cocktail */}
          <path d="M 95,100 Q 125,125 140,118" stroke="#120c1f" strokeWidth="11" strokeLinecap="round" />
          <path d="M 95,100 Q 125,125 140,118" stroke="#e879f9" strokeWidth="1.5" fill="none" />
          {/* Slender delicate anime hand with painted nails */}
          <circle cx="145" cy="116" r="4.5" fill="#ffedd5" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="147" cy="114" r="1.5" fill="#d946ef" />

          {/* Right Arm: Resting lightly against her waist */}
          <path d="M 35,100 Q 18,130 25,155" stroke="#120c1f" strokeWidth="11" strokeLinecap="round" />
          <path d="M 35,100 Q 18,130 25,155" stroke="#06b6d4" strokeWidth="1.5" fill="none" />
          <circle cx="26" cy="158" r="4.5" fill="#ffedd5" stroke="#78350f" strokeWidth="1.2" />

          {/* Slender Graceful Anime Neck */}
          <rect x="60" y="65" width="10" height="15" fill="#ffedd5" stroke="#78350f" strokeWidth="1.2" />

          {/* Flowing Back Hair with Cyberpunk Neon Streaks */}
          <path
            d="M 40,40 Q 20,70 25,130 Q 38,110 38,80"
            fill="url(#cyberHairGrad)"
            stroke="#05030a"
            strokeWidth="2"
          />
          <path
            d="M 90,40 Q 110,70 105,130 Q 92,110 92,80"
            fill="url(#cyberHairGrad)"
            stroke="#05030a"
            strokeWidth="2"
          />
          {/* Neon hair streak on back hair */}
          <path d="M 28,75 Q 26,105 28,125" stroke="#06b6d4" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M 102,75 Q 104,105 102,125" stroke="#ec4899" strokeWidth="2.5" fill="none" strokeLinecap="round" />

          {/* PRETTY ANIME FACE (Delicate chin, soft jaw, high cheekbones) */}
          <path
            d="M 48,40 Q 48,72 65,78 Q 82,72 82,40 Z"
            fill="#fff7ed"
            stroke="#451a03"
            strokeWidth="2"
          />

          {/* Soft Pinkish-Magenta Anime Blush on Cheeks */}
          <ellipse cx="53" cy="62" rx="4.5" ry="2.2" fill="#f472b6" opacity="0.7" />
          <ellipse cx="77" cy="62" rx="4.5" ry="2.2" fill="#f472b6" opacity="0.7" />

          {/* Cute delicate anime nose */}
          <circle cx="65" cy="61" r="0.8" fill="#c2410c" />

          {/* Pretty Anime Lips with Soft Magenta Lip Sheen */}
          <path d="M 60,68 Q 65,71 70,68" stroke="#b91c1c" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <ellipse cx="65" cy="69" rx="2.5" ry="0.8" fill="#f43f5e" opacity="0.8" />

          {/* GORGEOUS LUMINOUS CYBERPUNK ANIME EYES (Bishoujo Anime Aesthetic) */}
          {/* Left Eye */}
          <g transform="translate(51, 48)">
            {/* Winged Eyeliner Lash */}
            <path d="M 0,3 Q 4,0 9,1" stroke="#090514" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M 8,0 L 11,-1" stroke="#090514" strokeWidth="1.8" strokeLinecap="round" />
            {/* Sparkling Magenta Iris */}
            <ellipse cx="5" cy="6.5" rx="3.8" ry="5.2" fill="url(#cyberGirlIris)" />
            <ellipse cx="5" cy="6" rx="1.8" ry="2.6" fill="#180424" />
            {/* Cyber Sparkle Highlights */}
            <circle cx="3.8" cy="4.2" r="1.6" fill="#ffffff" />
            <circle cx="6.5" cy="8" r="0.9" fill="#ffffff" />
            <circle cx="3.8" cy="8.5" r="0.6" fill="#22d3ee" />
            {/* Lower lash line */}
            <path d="M 2,10 Q 5,11 8,10" stroke="#701a75" strokeWidth="1.2" fill="none" />
            {/* Chic slender eyebrow */}
            <path d="M 0,-2 Q 5,-5 9,-3" stroke="#4a044e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>

          {/* Right Eye */}
          <g transform="translate(69, 48)">
            {/* Winged Eyeliner Lash */}
            <path d="M 0,1 Q 5,0 9,3" stroke="#090514" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M 7,-1 L 10,0" stroke="#090514" strokeWidth="1.8" strokeLinecap="round" />
            {/* Sparkling Magenta Iris */}
            <ellipse cx="4" cy="6.5" rx="3.8" ry="5.2" fill="url(#cyberGirlIris)" />
            <ellipse cx="4" cy="6" rx="1.8" ry="2.6" fill="#180424" />
            {/* Cyber Sparkle Highlights */}
            <circle cx="2.8" cy="4.2" r="1.6" fill="#ffffff" />
            <circle cx="5.5" cy="8" r="0.9" fill="#ffffff" />
            <circle cx="2.8" cy="8.5" r="0.6" fill="#22d3ee" />
            {/* Lower lash line */}
            <path d="M 1,10 Q 4,11 7,10" stroke="#701a75" strokeWidth="1.2" fill="none" />
            {/* Chic slender eyebrow */}
            <path d="M 0,-3 Q 4,-5 9,-2" stroke="#4a044e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>

          {/* STYLISH ANIME HAIR (Chic Layered Asymmetric Bob with Cyber Highlights) */}
          {/* Base Hair */}
          <path
            d="M 44,40 Q 40,15 65,12 Q 90,15 86,40 Q 92,30 90,20 Q 75,5 55,6 Q 38,15 44,40 Z"
            fill="url(#cyberHairGrad)"
            stroke="#05030a"
            strokeWidth="2.2"
          />

          {/* Sidelocks framing her pretty face */}
          <path d="M 45,38 Q 42,56 48,70 Q 50,56 50,42 Z" fill="url(#cyberHairGrad)" stroke="#05030a" strokeWidth="1.2" />
          <path d="M 85,38 Q 88,56 82,70 Q 80,56 80,42 Z" fill="url(#cyberHairGrad)" stroke="#05030a" strokeWidth="1.2" />

          {/* Electric Cyan & Hot Pink Sidelock Streaks */}
          <path d="M 46,45 Q 43,58 48,68" stroke="#06b6d4" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 84,45 Q 87,58 82,68" stroke="#d946ef" strokeWidth="2" fill="none" strokeLinecap="round" />

          {/* Anime Layered Bangs */}
          <polygon points="48,26 54,42 56,25" fill="url(#cyberHairGrad)" />
          <polygon points="55,25 61,45 63,24" fill="url(#cyberHairGrad)" />
          <polygon points="62,24 68,43 70,25" fill="url(#cyberHairGrad)" />
          <polygon points="69,25 76,40 78,27" fill="url(#cyberHairGrad)" />

          {/* Anime Hair Gloss Highlight */}
          <path
            d="M 48,24 Q 65,18 82,24"
            stroke="#e879f9"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />

          {/* Playful Ahoge strand on top */}
          <path
            d="M 64,12 Q 68,0 74,4 Q 72,9 68,13"
            stroke="#05030a"
            strokeWidth="1.8"
            fill="url(#cyberHairGrad)"
          />
        </g>
      </svg>
    </div>
  );
};
