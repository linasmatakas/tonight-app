import React from 'react';
import { Shield } from 'lucide-react';
import { Icon, Stack, Row } from '#shared/ui';
import { IconSize, IconTone, LayoutAlign } from '#shared/types';
import { NeonStreetArt, PalmCoveArt } from './FooterNeonArt';

export function AppFooter() {
  return (
    <footer className="relative mx-auto w-full max-w-7xl px-page-x text-body-muted">
      <div aria-hidden="true" className="w-full neon-hairline" />
      <div className="flex flex-col items-center justify-between gap-6 pt-10 pb-10 sm:pt-12 sm:pb-12 md:flex-row md:items-end">
        {/* Left: Cinematic Neon Street (aligns with header left edge) */}
        <div className="hidden md:flex items-end">
          <NeonStreetArt />
        </div>

        {/* Center: Trust & Brand Copy */}
        <div className="text-center md:pb-2">
          <Stack align={LayoutAlign.CENTER} sm>
            <div className="text-content-secondary">
              <Row wrap center sm>
                <span className="inline-flex items-center gap-1.5">
                  <Icon icon={Shield} size={IconSize.SM} tone={IconTone.ACCENT} />
                  100% Anonymous Sharing
                </span>
                <span className="hidden sm:inline text-line-strong">•</span>
                <span>Local & Global Discovery</span>
              </Row>
            </div>
            <p>© {new Date().getFullYear()} tonite — What&apos;s the move tonight?</p>
          </Stack>
        </div>

        {/* Right: Palm Cove (aligns with header right edge) */}
        <div className="hidden md:flex items-end">
          <PalmCoveArt />
        </div>

        {/* Mobile / Compact: Both neon horizons flanking bottom edge */}
        <div className="flex w-full items-end justify-between gap-4 md:hidden">
          <NeonStreetArt />
          <PalmCoveArt />
        </div>
      </div>
    </footer>
  );
}
