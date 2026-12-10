import React from 'react';
import { IntroFrame } from './IntroFrame';

export function CityGirlFrame() {
  return (
    <IntroFrame
      src="/assets/intro_girl_exploring.webp"
      alt="Anime girl exploring European coastal town at sunset"
      frameAccentClassName="border-amber-500/20 md:border-amber-500/25 via-amber-950/20"
    />
  );
}
