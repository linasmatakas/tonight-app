import React from 'react';
import { Button, Label } from '../../ui';

export interface QuickTestUsersSwitcherProps {
  onSelectUser: (userNum: number, email: string) => void;
  disabled?: boolean;
}

export const QuickTestUsersSwitcher: React.FC<QuickTestUsersSwitcherProps> = ({
  onSelectUser,
  disabled = false,
}) => {
  const actionSelectUser = (userNum: number, email: string) => () => {
    onSelectUser(userNum, email);
  };

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-2.5">
      <div className="flex items-center justify-between mb-1.5">
        <Label as="span" variant="secondary" size="2xs">Example Users (1-Click Login)</Label>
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
              onClick={actionSelectUser(num, testEmail)}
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

