import React from 'react';
import { IntroFrame } from './IntroFrame';

export function CyberpunkBarFrame() {
  return (
    <IntroFrame
      src="/assets/intro_women_bar.webp"
      alt="Women enjoying drinks and cocktails at a stylish city bar"
      label="Nightlife • Bar & Cocktails"
      frameAccentClassName="border-none md:border-fuchsia-500/25 via-fuchsia-950/25"
      badgeAccentClassName="bg-fuchsia-950/80 border-fuchsia-500/30 text-fuchsia-300"
      alignRightOnMobile={true}
    />
  );
}

