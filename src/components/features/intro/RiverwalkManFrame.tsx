import React from 'react';
import { IntroFrame } from './IntroFrame';

export function RiverwalkManFrame() {
  return (
    <IntroFrame
      src="/assets/intro_man_festival.webp"
      alt="Man enjoying an outdoor evening festival with ambient lights and crowd"
      label="Outdoors • Festival Night"
      frameAccentClassName="border-teal-500/20 md:border-teal-500/25 via-teal-950/25"
      badgeAccentClassName="bg-teal-950/80 border-teal-500/30 text-teal-300"
    />
  );
}

