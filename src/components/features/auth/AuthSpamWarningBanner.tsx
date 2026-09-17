import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { AuthPromptReason, AuthPromptReasonEnum } from '../../../types';

export interface AuthSpamWarningBannerProps {
  reason?: AuthPromptReason;
}

export const AuthSpamWarningBanner: React.FC<AuthSpamWarningBannerProps> = ({ reason }) => {
  if (!reason) {
    return <></>;
  }

  const isCreate = reason === AuthPromptReasonEnum.CREATE;

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-100 block">
            {isCreate ? 'Registration Required to Post Plans' : 'Registration Required to +1 Activities'}
          </span>
          <p className="mt-1 text-[11px] text-amber-200/80 leading-relaxed">
            {isCreate
              ? 'To protect Tonight from commercial advertising and spam, creating new plans is reserved for verified registered accounts.'
              : 'To keep trends genuine, only registered members can +1 activities into their nightly itinerary.'}
          </p>
        </div>
      </div>
    </div>
  );
};
