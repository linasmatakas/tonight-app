import React from 'react';
import { useFormFieldValue } from '#shared/hooks/ui';
import { ButtonSize, ButtonVariant, type FormFieldStore } from '#shared/types';
import { Button, Row } from '#shared/ui';

export interface SendVerificationCodeRowProps {
  emailStore: FormFieldStore<string>;
  codeSent: boolean;
  sendingCode: boolean;
  resendCooldown: number;
  disabled: boolean;
  onSendCode: () => void;
  idleHint?: string;
  sentHint?: string;
}

export function SendVerificationCodeRow({
  emailStore,
  codeSent,
  sendingCode,
  resendCooldown,
  disabled,
  onSendCode,
  idleHint = 'Step 1: Get 6-digit verification code',
  sentHint = 'Verification code sent to email.',
}: SendVerificationCodeRowProps) {
  const email = useFormFieldValue(emailStore);
  return (
    <Row between>
      <span className="text-body-muted">{codeSent ? sentHint : idleHint}</span>
      <Button
        type="button"
        variant={ButtonVariant.ACCENT_SOFT}
        size={ButtonSize.XS}
        onClick={onSendCode}
        disabled={disabled || resendCooldown > 0 || !email.trim()}
      >
        {sendingCode
          ? 'Sending...'
          : resendCooldown > 0
            ? `Resend in ${resendCooldown}s`
            : codeSent
              ? 'Resend Code'
              : 'Send Verification Code'}
      </Button>
    </Row>
  );
}
