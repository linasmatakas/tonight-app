import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAppForm } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { resetPasswordSchema } from '#shared/schemas/auth';
import {
  AuthFormField,
  ButtonSize,
  ButtonVariant,
  IconSize,
  IconTone,
  LabelVariant,
  ToastVariant,
  VerificationPurpose,
} from '#shared/types';
import { Button, Form, FormErrorBanner, Icon, IconButton, InputField, Row, Stack } from '#shared/ui';
import { useEmailVerificationCode } from './useEmailVerificationCode';
import { useAuth } from '../store/useAuth';
import { PasswordStrengthChecklist } from './PasswordStrengthChecklist';
import { SendVerificationCodeRow } from './SendVerificationCodeRow';

export interface ResetPasswordFormProps {
  initialEmail?: string;
  formId?: string;
  onSuccess: () => void | Promise<void>;
  onBackToLogin: (email: string) => void;
  onSubmittingChange?: (submitting: boolean) => void;
  suppressSuccessToast?: boolean;
}

export function ResetPasswordForm({
  initialEmail = '',
  formId,
  onSuccess,
  onBackToLogin,
  onSubmittingChange,
  suppressSuccessToast = false,
}: ResetPasswordFormProps) {
  const resetPassword = useAuth((s) => s.resetPassword);
  const triggerToast = useToast((s) => s.triggerToast);

  const [showPassword, setShowPassword] = useState(false);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const { sendingCode, codeSent, resendCooldown, sendCode } = useEmailVerificationCode({
    purpose: VerificationPurpose.RESET_PASSWORD,
    sentToastTitle: 'Reset code sent ✉️',
    getSentToastDescription: (email) => `If an account exists for ${email}, we sent a 6-digit code.`,
    errorFallback: 'Failed to send reset code',
  });

  const form = useAppForm({
    schema: resetPasswordSchema,
    defaultValues: {
      email: initialEmail,
      verificationCode: '',
      newPassword: '',
    },
    disabled: sendingCode,
  });

  const { isSubmitting, isDisabled } = form;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting || sendingCode);
  }, [isSubmitting, sendingCode, onSubmittingChange]);

  const actionSendCode = async () => {
    const cleanEmail = form.getValue('email').trim();
    const isEmailValid = await form.trigger('email');
    if (!cleanEmail || !isEmailValid) {
      return;
    }

    setGeneralError(undefined);
    const outcome = await sendCode(cleanEmail);
    if (!outcome.ok) {
      form.setError('email', { message: outcome.message });
    }
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);
    const res = await resetPassword(data.email, data.verificationCode, data.newPassword);
    if (!res.ok) {
      const targetField = res.field || AuthFormField.GENERAL;
      const message = res.error || 'Password reset failed';
      if (targetField === AuthFormField.EMAIL) {
        form.setError('email', { message });
      } else if (targetField === AuthFormField.CODE) {
        form.setError('verificationCode', { message });
      } else if (targetField === AuthFormField.PASSWORD) {
        form.setError('newPassword', { message });
      } else {
        setGeneralError(message);
      }
      triggerToast('Password reset failed', message, ToastVariant.ERROR);
      return;
    }

    if (!suppressSuccessToast) {
      triggerToast('Password updated! 🌙', 'You are signed in with your new password.', ToastVariant.SUCCESS);
    }
    await onSuccess();
  });

  const actionBack = () => {
    onBackToLogin(form.getValue('email'));
  };

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      <Row sm>
        <Button
          type="button"
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          compact
          disabled={isDisabled}
          onClick={actionBack}
          leftIcon={<Icon icon={ArrowLeft} size={IconSize.XS} />}
        >
          Back to Sign In
        </Button>
      </Row>

      <Stack sm>
        <InputField
          {...form.getField('email')}
          type="email"
          label="Email"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={Mail} size={IconSize.MD} tone={IconTone.MUTED} />}
          placeholder="e.g. your@email.com"
        />
        <SendVerificationCodeRow
          emailStore={form.getFieldStore('email')}
          codeSent={codeSent}
          sendingCode={sendingCode}
          resendCooldown={resendCooldown}
          disabled={isDisabled}
          onSendCode={actionSendCode}
          idleHint="Step 1: Get 6-digit reset code"
          sentHint="If an account exists, a code was sent."
        />
      </Stack>

      <InputField
        {...form.getField('verificationCode')}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        label="Verification Code (6 Digits)"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Icon icon={ShieldCheck} size={IconSize.MD} tone={IconTone.MUTED} />}
        placeholder="Enter 6-digit code"
        className="font-mono tracking-widest text-center"
      />

      <Stack sm>
        <InputField
          {...form.getField('newPassword')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          label="New Password"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={Lock} size={IconSize.MD} tone={IconTone.MUTED} />}
          rightElement={
            <IconButton
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              onClick={actionToggleShowPassword}
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              icon={<Icon icon={showPassword ? EyeOff : Eye} size={IconSize.MD} />}
            />
          }
          placeholder=""
        />
        <PasswordStrengthChecklist passwordStore={form.getFieldStore('newPassword')} />
      </Stack>

      <FormErrorBanner message={generalError} />
    </Form>
  );
}
