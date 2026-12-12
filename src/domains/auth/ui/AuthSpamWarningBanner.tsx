import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AuthPromptReason, IconSize, IconTone, NoticeVariant } from '#shared/types';
import { Icon, Notice } from '#shared/ui';

export interface AuthSpamWarningBannerProps {
  reason?: AuthPromptReason;
}

export function AuthSpamWarningBanner({ reason }: AuthSpamWarningBannerProps) {
  if (!reason || reason === AuthPromptReason.GENERAL) {
    return <></>;
  }

  const isCreate = reason === AuthPromptReason.CREATE;

  return (
    <Notice
      variant={NoticeVariant.WARNING}
      icon={<Icon icon={ShieldAlert} size={IconSize.LG} tone={IconTone.WARNING} className="mt-0.5" />}
      title={isCreate ? 'Registration Required to Post Plans' : 'Registration Required to +1 Activities'}
    >
      <p>
        {isCreate
          ? 'To protect Tonight from commercial advertising and spam, creating new plans is reserved for verified registered accounts.'
          : 'To keep trends genuine, only registered members can +1 activities into their nightly itinerary.'}
      </p>
    </Notice>
  );
}
