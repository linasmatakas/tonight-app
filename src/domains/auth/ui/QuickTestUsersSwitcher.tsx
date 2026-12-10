import React from 'react';
import { Button, Card, Label, Row, Stack } from '#shared/ui';
import { LabelAsTag, LabelVariant, LabelSize, ButtonVariant, ButtonSize } from '#shared/types';

const DEMO_USER_PASSWORD = 'Password1!';

const DEMO_USERS = [
  { label: 'Maya', email: 'maya@tonight.dev' },
  { label: 'Lukas', email: 'lukas@tonight.dev' },
  { label: 'Sara', email: 'sara@tonight.dev' },
  { label: 'Kenji', email: 'kenji@tonight.dev' },
  { label: 'Elena', email: 'elena@tonight.dev' },
] as const;

export interface QuickTestUsersSwitcherProps {
  onSelectUser: (label: string, email: string, password: string) => void;
  disabled?: boolean;
}

export function QuickTestUsersSwitcher({ onSelectUser, disabled = false }: QuickTestUsersSwitcherProps) {
  const actionSelectUser = (label: string, email: string) => () => {
    onSelectUser(label, email, DEMO_USER_PASSWORD);
  };

  return (
    <Card compact>
      <Stack sm>
        <Row between>
          <Label as={LabelAsTag.SPAN} variant={LabelVariant.SECONDARY} size={LabelSize.TWO_XS}>
            Demo Users (1-Click Login)
          </Label>
          <span className="text-caption font-mono">pw: {DEMO_USER_PASSWORD}</span>
        </Row>
        <div className="grid grid-cols-5 gap-1">
          {DEMO_USERS.map(({ label, email }) => (
            <Button
              key={email}
              type="button"
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.XS}
              compact
              disabled={disabled}
              onClick={actionSelectUser(label, email)}
            >
              {label}
            </Button>
          ))}
        </div>
      </Stack>
    </Card>
  );
}
