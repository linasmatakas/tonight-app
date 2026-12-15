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

function formatCooldown(seconds: number): string {
  if (seconds > 60) {
    return `${Math.ceil(seconds / 60)}m`;
  }
  return `${seconds}s`;
}

function getSendCodeButtonLabel(sendingCode: boolean, resendCooldown: number, codeSent: boolean): string {
  if (sendingCode) {
    return 'Sending...';
  }
  if (resendCooldown > 0) {
    return `Resend in ${formatCooldown(resendCooldown)}`;
  }
  return codeSent ? 'Resend Code' : 'Send Verification Code';
}

export function SendVerificationCodeRow({
  emailStore,
  codeSent,
  sendingCode,
  resendCooldown,
  disabled,
  onSendCode,
  idleHint = 'Get 6-digit verification code',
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
        {getSendCodeButtonLabel(sendingCode, resendCooldown, codeSent)}
      </Button>
    </Row>
  );
}
