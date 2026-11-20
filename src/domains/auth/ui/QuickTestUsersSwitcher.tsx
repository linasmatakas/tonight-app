import React from 'react';
import { Button, Card, Label, Row, Stack } from '#shared/ui';
import {
  LabelAsTag,
  LabelVariant,
  LabelSize,
  ButtonVariant,
  ButtonSize,
} from '#shared/types';

export interface QuickTestUsersSwitcherProps {
  onSelectUser: (userNum: number, email: string) => void;
  disabled?: boolean;
}

export function QuickTestUsersSwitcher({
  onSelectUser,
  disabled = false,
}: QuickTestUsersSwitcherProps) {
  const actionSelectUser = (userNum: number, email: string) => () => {
    onSelectUser(userNum, email);
  };

  return (
    <Card compact>
      <Stack sm>
        <Row between>
          <Label as={LabelAsTag.SPAN} variant={LabelVariant.SECONDARY} size={LabelSize.TWO_XS}>
            Example Users (1-Click Login)
          </Label>
          <span className="text-caption font-mono">pw: password1</span>
        </Row>
        <div className="grid grid-cols-5 gap-1">
          {[1, 2, 3, 4, 5].map((num) => {
            const testEmail = `test-user-${num}@example.com`;
            return (
              <Button
                key={num}
                type="button"
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                compact
                disabled={disabled}
                onClick={actionSelectUser(num, testEmail)}
              >
                User {num}
              </Button>
            );
          })}
        </div>
      </Stack>
    </Card>
  );
};

