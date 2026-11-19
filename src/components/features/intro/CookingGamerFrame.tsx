import React from 'react';
import { IntroFrame } from './IntroFrame';

export function CookingGamerFrame() {
  return (
    <IntroFrame
      src="/assets/intro_boy_home.webp"
      alt="Anime boy preparing food at home kitchen with battlestation gaming setup"
      label="Staying In • Cozy Night & Gaming"
      frameAccentClassName="border-indigo-500/20 md:border-indigo-500/25 via-indigo-950/25"
      badgeAccentClassName="bg-indigo-950/80 border-indigo-500/30 text-indigo-300"
      alignRightOnMobile={true}
    />
  );
}
