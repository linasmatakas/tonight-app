import React from 'react';
import { Button } from '#shared/ui';
import { ButtonVariant, ButtonSize } from '#shared/types';

export interface GuestAuthNoticeProps {
  onRegisterClick: () => void;
}

export function GuestAuthNotice({ onRegisterClick }: GuestAuthNoticeProps) {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-semibold text-amber-100 block">Registration Required to Publish</span>
          <span className="text-[11px] text-amber-200/80">
            To prevent spam and advertising bots, posting plans is reserved for registered members.
          </span>
        </div>
        <Button
          type="button"
          variant={ButtonVariant.PRIMARY}
          size={ButtonSize.XS}
          onClick={onRegisterClick}
          className="shrink-0 font-bold !bg-amber-500 hover:!bg-amber-400 !text-zinc-950"
        >
          Register
        </Button>
      </div>
    </div>
  );
}
