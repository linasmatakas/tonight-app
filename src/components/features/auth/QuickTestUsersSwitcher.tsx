import React from 'react';
import { Button, Label } from '../../ui';

export interface QuickTestUsersSwitcherProps {
  variant?: 'pills' | 'grid';
  currentEmail?: string;
  onSelectUser: (userNum: number, email: string) => void;
  disabled?: boolean;
}

export const QuickTestUsersSwitcher: React.FC<QuickTestUsersSwitcherProps> = ({
  variant = 'pills',
  currentEmail,
  onSelectUser,
  disabled = false,
}) => {
  if (variant === 'grid') {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-xs">
        <div className="flex items-center justify-between mb-2">
          <Label as="span" variant="secondary" size="xs">Switch Test User (New York)</Label>
          <span className="text-[10px] text-zinc-400 font-mono">pw: password1</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((num) => {
            const testEmail = `test-user-${num}@example.com`;
            const isCurrent = currentEmail?.toLowerCase() === testEmail;
            return (
              <Button
                key={num}
                type="button"
                variant={isCurrent ? 'primary' : 'secondary'}
                size="xs"
                disabled={disabled}
                onClick={() => onSelectUser(num, testEmail)}
                className={`!flex-col !h-auto !py-1.5 !px-1 ${
                  isCurrent
                    ? '!border-violet-500 !bg-violet-600/30 text-white font-bold'
                    : '!border-zinc-800 !bg-zinc-900/80 text-zinc-300 hover:!border-violet-500/60'
                }`}
              >
                <span className="text-[11px] font-bold">User {num}</span>
                <span className="text-[9px] text-zinc-400 font-normal">
                  {num === 3 ? 'Name' : 'Alias'}
                </span>
              </Button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-2.5">
      <div className="flex items-center justify-between mb-1.5">
        <Label as="span" variant="secondary" size="2xs">Quick Test Users (New York)</Label>
        <span className="text-[10px] text-zinc-400 font-mono">pw: password1</span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((num) => {
          const testEmail = `test-user-${num}@example.com`;
          return (
            <Button
              key={num}
              type="button"
              variant="secondary"
              size="xs"
              disabled={disabled}
              onClick={() => onSelectUser(num, testEmail)}
              className="!py-1 !text-[11px] !border-zinc-700 !bg-zinc-800/90 text-zinc-200 hover:!border-violet-500 hover:!bg-violet-950/40 hover:text-white justify-center"
            >
              User {num}
            </Button>
          );
        })}
      </div>
    </div>
  );
};
