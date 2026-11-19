import React from 'react';
import { Shield, Sparkles } from 'lucide-react';
import { Icon, Stack, Row } from '#shared/ui';
import { IconSize, IconTone, LayoutAlign } from '#shared/types';

export function AppFooter() {
  return (
    <footer className="relative mx-auto max-w-7xl px-page-x pt-8 pb-12 border-t border-line-subtle text-center text-body-muted">
      <Stack align={LayoutAlign.CENTER} sm>
        <div className="text-content-secondary">
          <Row wrap center sm>
            <span className="inline-flex items-center gap-1.5">
              <Icon icon={Shield} size={IconSize.SM} tone={IconTone.ACCENT} />
              100% Anonymous Sharing
            </span>
            <span className="hidden sm:inline text-line-strong">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Icon icon={Sparkles} size={IconSize.SM} tone={IconTone.WARNING} />
              3 Activities Nightly Limit
            </span>
            <span className="hidden sm:inline text-line-strong">•</span>
            <span>Local & Global Discovery</span>
          </Row>
        </div>
        <p>© {new Date().getFullYear()} tonite — What's the move tonight?</p>
      </Stack>
    </footer>
  );
}

