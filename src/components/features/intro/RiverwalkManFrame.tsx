import React from 'react';

export const RiverwalkManFrame: React.FC = () => {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl border border-teal-500/20 bg-gradient-to-br from-zinc-950 via-teal-950/25 to-zinc-900 shadow-xl group">
      {/* Heavy Anime Style SVG Illustration */}
      <svg
        viewBox="0 0 500 360"
        className="w-full h-full object-cover select-none"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="riverTwilight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b1329" />
            <stop offset="40%" stopColor="#122543" />
            <stop offset="75%" stopColor="#0f4a56" />
            <stop offset="100%" stopColor="#0d9488" />
          </linearGradient>

          <linearGradient id="waterFlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a2330" />
            <stop offset="40%" stopColor="#0c3848" />
            <stop offset="100%" stopColor="#041a24" />
          </linearGradient>

          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#fde047" stopOpacity="0.6" />
            <stop offset="70%" stopColor="#eab308" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ca8a04" stopOpacity="0" />
          </radialGradient>

          {/* Handsome Anime Boy Eye Gradient */}
          <linearGradient id="animeRiverEye" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f3e3e" />
            <stop offset="45%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#5eead4" />
          </linearGradient>

          {/* Anime Hair Gradient */}
          <linearGradient id="animeRiverHair" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="60%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
        </defs>

        {/* 1. Evening Twilight Sky */}
        <rect width="500" height="220" fill="url(#riverTwilight)" />

        {/* Crescent Moon & Shimmering Evening Stars */}
        <path d="M 85,32 A 15 15 0 0 1 96,56 A 18 18 0 1 0 85,32 Z" fill="#fef08a" opacity="0.9" />
        <circle cx="150" cy="40" r="1.5" fill="#ffffff" opacity="0.8" />
        <circle cx="230" cy="26" r="1.2" fill="#ffffff" opacity="0.65" />
        <circle cx="310" cy="42" r="1.6" fill="#ffffff" opacity="0.85" />
        <circle cx="420" cy="28" r="1.3" fill="#ffffff" opacity="0.75" />
        <circle cx="470" cy="50" r="1.5" fill="#ffffff" opacity="0.8" />

        {/* 2. Distant City Skyline Across the River */}
        <path
          d="M 0,140 L 40,140 L 40,110 L 65,110 L 65,140 L 110,140 L 110,90 L 135,90 L 135,140 L 180,140 L 195,120 L 220,120 L 235,140 L 290,140 L 305,98 L 325,98 L 340,140 L 410,140 L 410,82 L 435,82 L 435,140 L 500,140 L 500,220 L 0,220 Z"
          fill="#08101a"
        />
        {/* Tiny skyline windows & towers */}
        <circle cx="122" cy="105" r="1.5" fill="#fef08a" opacity="0.85" />
        <circle cx="122" cy="115" r="1.5" fill="#38bdf8" opacity="0.75" />
        <circle cx="315" cy="110" r="1.5" fill="#fef08a" opacity="0.85" />
        <circle cx="422" cy="98" r="1.5" fill="#fef08a" opacity="0.85" />
        <circle cx="422" cy="110" r="1.5" fill="#38bdf8" opacity="0.75" />

        {/* 3. Illuminated Arched Bridge Over the River */}
        <path
          d="M 160,146 L 490,146 L 490,165 Q 440,165 420,150 Q 400,165 350,165 Q 330,150 310,165 Q 260,165 240,150 Q 220,165 180,165 Z"
          fill="#0c1b27"
          stroke="#1e3a5f"
          strokeWidth="1.5"
        />
        {/* Bridge lights */}
        <circle cx="200" cy="148" r="2" fill="#fef08a" />
        <circle cx="260" cy="148" r="2" fill="#fef08a" />
        <circle cx="320" cy="148" r="2" fill="#fef08a" />
        <circle cx="380" cy="148" r="2" fill="#fef08a" />
        <circle cx="440" cy="148" r="2" fill="#fef08a" />

        {/* 4. River Water Surface with Golden & Cyan Reflections */}
        <rect y="158" width="500" height="92" fill="url(#waterFlow)" />
        {/* Glowing water ripples */}
        <path
          d="M 120,175 Q 160,172 200,175 M 240,182 Q 290,179 340,182 M 380,176 Q 420,174 460,176 M 140,195 Q 210,192 280,195 M 320,205 Q 400,201 480,205 M 80,215 Q 160,212 240,215"
          stroke="#14b8a6"
          strokeWidth="1.5"
          fill="none"
          strokeDasharray="18,12"
          opacity="0.65"
        />
        {/* Bridge reflections in river */}
        <ellipse cx="260" cy="180" rx="35" ry="3.5" fill="#fef08a" opacity="0.3" />
        <ellipse cx="380" cy="180" rx="35" ry="3.5" fill="#fef08a" opacity="0.3" />

        {/* 5. River Walk Promenade & Railing */}
        <polygon points="0,230 500,230 500,360 0,360" fill="#111822" stroke="#223142" strokeWidth="2" />
        <line x1="0" y1="270" x2="500" y2="270" stroke="#1a2533" strokeWidth="2" />
        <line x1="0" y1="315" x2="500" y2="315" stroke="#1a2533" strokeWidth="2" />

        {/* Ornate Street Lamps on the Promenade */}
        <g transform="translate(65, 145)">
          <circle cx="0" cy="20" r="40" fill="url(#lampGlow)" />
          <line x1="0" y1="20" x2="0" y2="105" stroke="#070b10" strokeWidth="4" />
          <path d="M -9,16 L 9,16 L 6,32 L -6,32 Z" fill="#fef9c3" stroke="#070b10" strokeWidth="1.5" />
          <path d="M -13,16 Q 0,8 13,16" stroke="#070b10" strokeWidth="2" fill="none" />
        </g>
        <g transform="translate(435, 145)">
          <circle cx="0" cy="20" r="40" fill="url(#lampGlow)" />
          <line x1="0" y1="20" x2="0" y2="105" stroke="#070b10" strokeWidth="4" />
          <path d="M -9,16 L 9,16 L 6,32 L -6,32 Z" fill="#fef9c3" stroke="#070b10" strokeWidth="1.5" />
          <path d="M -13,16 Q 0,8 13,16" stroke="#070b10" strokeWidth="2" fill="none" />
        </g>

        {/* Willow Foliage in Top Right Corner */}
        <path d="M 450,0 Q 420,50 400,90 M 470,0 Q 450,60 440,110 M 490,0 Q 480,45 470,85" stroke="#042f2e" strokeWidth="4" fill="none" />
        <circle cx="410" cy="70" r="8" fill="#047857" opacity="0.6" />
        <circle cx="440" cy="85" r="9" fill="#059669" opacity="0.5" />
        <circle cx="465" cy="65" r="7" fill="#10b981" opacity="0.4" />

        {/* 6. Background Anime Characters Strolling on Promenade */}
        {/* Anime Couple */}
        <g id="bg-couple" transform="translate(95, 205)">
          <ellipse cx="20" cy="7" rx="3.5" ry="4" fill="#334155" />
          <path d="M 16,11 L 24,11 L 26,28 L 14,28 Z" fill="#475569" />
          <line x1="17" y1="28" x2="16" y2="40" stroke="#1e293b" strokeWidth="2" />
          <line x1="23" y1="28" x2="24" y2="40" stroke="#1e293b" strokeWidth="2" />
          <ellipse cx="32" cy="9" rx="3.5" ry="4" fill="#334155" />
          <path d="M 28,13 L 36,13 L 38,28 L 26,28 Z" fill="#0284c7" />
          <line x1="29" y1="28" x2="28" y2="39" stroke="#1e293b" strokeWidth="2" />
          <line x1="35" y1="28" x2="36" y2="39" stroke="#1e293b" strokeWidth="2" />
        </g>

        {/* Dog Walker */}
        <g id="bg-dogwalker" transform="translate(365, 206)">
          <ellipse cx="15" cy="7" rx="3" ry="3.5" fill="#334155" />
          <path d="M 12,11 L 18,11 L 19,26 L 11,26 Z" fill="#d97706" />
          <line x1="13" y1="26" x2="12" y2="37" stroke="#1e293b" strokeWidth="2" />
          <line x1="17" y1="26" x2="18" y2="37" stroke="#1e293b" strokeWidth="2" />
          <line x1="18" y1="19" x2="32" y2="32" stroke="#64748b" strokeWidth="1" />
          <rect x="30" y="28" width="10" height="6" rx="2" fill="#78350f" />
          <circle cx="41" cy="29" r="2.5" fill="#78350f" />
          <line x1="32" y1="34" x2="32" y2="38" stroke="#78350f" strokeWidth="1.5" />
          <line x1="38" y1="34" x2="38" y2="38" stroke="#78350f" strokeWidth="1.5" />
        </g>

        {/* River Promenade Railing */}
        <g id="river-railing">
          <line x1="0" y1="240" x2="500" y2="240" stroke="#080c14" strokeWidth="6" />
          <line x1="0" y1="258" x2="500" y2="258" stroke="#1e293b" strokeWidth="3" />
          {[0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400, 440, 480].map((x) => (
            <line key={x} x1={x} y1={240} x2={x} y2="265" stroke="#080c14" strokeWidth="3.5" />
          ))}
        </g>

        {/* 7. MAIN CHARACTER: HANDSOME ANIME YOUNG MAN (Bishounen) */}
        {/* Leaning casually on the railing, enjoying the evening breeze */}
        <g id="handsome-anime-riverwalk-man" transform="translate(195, 125)">
          {/* Ground Shadow */}
          <ellipse cx="45" cy="195" rx="38" ry="9" fill="#03070d" opacity="0.65" />

          {/* Slim-fit Pants */}
          <path d="M 32,130 L 34,190 L 24,193 L 22,190 L 25,130 Z" fill="#1e293b" stroke="#0a0f18" strokeWidth="2" />
          <path d="M 52,130 L 56,190 L 68,193 L 68,190 L 58,130 Z" fill="#1e293b" stroke="#0a0f18" strokeWidth="2" />
          {/* Clean White Sneakers with teal detail */}
          <rect x="20" y="188" width="16" height="7" rx="3" fill="#ffffff" stroke="#0a0f18" strokeWidth="1.5" />
          <line x1="22" y1="192" x2="32" y2="192" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="56" y="188" width="16" height="7" rx="3" fill="#ffffff" stroke="#0a0f18" strokeWidth="1.5" />
          <line x1="58" y1="192" x2="68" y2="192" stroke="#0d9488" strokeWidth="1.5" />

          {/* Torso & Stylish Teal Windbreaker Jacket */}
          <path
            d="M 22,65 Q 45,60 68,65 L 65,132 Q 45,135 24,132 Z"
            fill="#0d9488"
            stroke="#042f2e"
            strokeWidth="2.4"
          />

          {/* Inner Cozy Charcoal Hoodie with Drawstrings */}
          <polygon points="36,62 54,62 45,98" fill="#334155" stroke="#0a0f18" strokeWidth="1.5" />
          <polygon points="40,64 50,64 45,85" fill="#e2e8f0" stroke="#0a0f18" strokeWidth="1" />
          {/* Hoodie drawstrings */}
          <line x1="42" y1="78" x2="40" y2="95" stroke="#f1f5f9" strokeWidth="1.5" />
          <line x1="48" y1="78" x2="50" y2="95" stroke="#f1f5f9" strokeWidth="1.5" />

          {/* Arms resting casually on the railing */}
          {/* Left arm */}
          <path d="M 24,68 L 6,95 L 26,102" stroke="#0d9488" strokeWidth="11" strokeLinecap="round" />
          <path d="M 24,68 L 6,95 L 26,102" stroke="#042f2e" strokeWidth="1.5" fill="none" />
          <circle cx="27" cy="102" r="5" fill="#ffedd5" stroke="#451a03" strokeWidth="1.5" />

          {/* Right arm */}
          <path d="M 66,68 L 84,95 L 64,102" stroke="#0d9488" strokeWidth="11" strokeLinecap="round" />
          <path d="M 66,68 L 84,95 L 64,102" stroke="#042f2e" strokeWidth="1.5" fill="none" />
          <circle cx="63" cy="102" r="5" fill="#ffedd5" stroke="#451a03" strokeWidth="1.5" />

          {/* Slender Delicate Bishounen Neck */}
          <rect x="41" y="46" width="8" height="15" fill="#ffedd5" stroke="#78350f" strokeWidth="1.2" />

          {/* HANDSOME PRETTY ANIME FACE (Tapered chin, high cheekbones) */}
          <path
            d="M 33,25 Q 33,48 45,54 Q 57,48 57,25 Z"
            fill="#fff7ed"
            stroke="#451a03"
            strokeWidth="2.2"
          />

          {/* Gentle Pink Anime Blush on Cheeks */}
          <ellipse cx="37" cy="40" rx="3.5" ry="1.8" fill="#fda4af" opacity="0.65" />
          <ellipse cx="53" cy="40" rx="3.5" ry="1.8" fill="#fda4af" opacity="0.65" />

          {/* Cute delicate anime nose */}
          <circle cx="45" cy="39" r="0.8" fill="#c2410c" />

          {/* Serene relaxed anime smile */}
          <path d="M 41,45 Q 45,48 49,45" stroke="#991b1b" strokeWidth="1.8" fill="none" strokeLinecap="round" />

          {/* GORGEOUS ANIME EYES (Relaxed, serene gaze out across the water) */}
          {/* Left Eye */}
          <g transform="translate(34, 30)">
            <path d="M 0,3 Q 4,0 9,2" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <ellipse cx="5" cy="6.5" rx="3.5" ry="4.8" fill="url(#animeRiverEye)" />
            <ellipse cx="5" cy="6" rx="1.6" ry="2.4" fill="#042f2e" />
            {/* Highlights */}
            <circle cx="3.8" cy="4.2" r="1.4" fill="#ffffff" />
            <circle cx="6.5" cy="8" r="0.8" fill="#ffffff" />
            {/* Lower lash line */}
            <path d="M 2,9.8 Q 5,10.6 7,9.8" stroke="#0f766e" strokeWidth="1" fill="none" />
            {/* Handsome Eyebrow */}
            <path d="M 0,-2 Q 4,-4 8,-2" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>

          {/* Right Eye */}
          <g transform="translate(47, 30)">
            <path d="M 0,2 Q 4,0 9,3" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <ellipse cx="4" cy="6.5" rx="3.5" ry="4.8" fill="url(#animeRiverEye)" />
            <ellipse cx="4" cy="6" rx="1.6" ry="2.4" fill="#042f2e" />
            {/* Highlights */}
            <circle cx="2.8" cy="4.2" r="1.4" fill="#ffffff" />
            <circle cx="5.5" cy="8" r="0.8" fill="#ffffff" />
            {/* Lower lash line */}
            <path d="M 2,9.8 Q 4,10.6 7,9.8" stroke="#0f766e" strokeWidth="1" fill="none" />
            {/* Handsome Eyebrow */}
            <path d="M 0,-3 Q 4,-4 8,-2" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>

          {/* STYLISH ANIME HAIR (Layered bishounen locks blowing gently in the breeze) */}
          {/* Hair Base */}
          <path
            d="M 30,28 Q 28,10 45,8 Q 62,10 60,28 Q 66,20 64,12 Q 52,0 35,2 Q 24,10 30,28 Z"
            fill="url(#animeRiverHair)"
            stroke="#0a0f18"
            strokeWidth="2.2"
          />

          {/* Sidelocks framing his handsome face */}
          <polygon points="31,24 28,38 34,30" fill="url(#animeRiverHair)" stroke="#0a0f18" strokeWidth="0.8" />
          <polygon points="59,24 62,38 56,30" fill="url(#animeRiverHair)" stroke="#0a0f18" strokeWidth="0.8" />

          {/* Anime Layered Bangs */}
          <polygon points="34,18 40,28 41,17" fill="url(#animeRiverHair)" stroke="#0a0f18" strokeWidth="0.8" />
          <polygon points="41,17 46,30 48,16" fill="url(#animeRiverHair)" stroke="#0a0f18" strokeWidth="0.8" />
          <polygon points="48,16 53,27 54,17" fill="url(#animeRiverHair)" stroke="#0a0f18" strokeWidth="0.8" />

          {/* Anime Hair Specular Highlight (Teal / Cyan Breeze Sheen) */}
          <path
            d="M 33,12 Q 45,6 57,12"
            stroke="#38bdf8"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />

          {/* Wind-blown hair strands */}
          <path d="M 58,18 Q 66,16 63,10" stroke="#0a0f18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M 44,8 Q 46,0 52,4" stroke="#0a0f18" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
};
