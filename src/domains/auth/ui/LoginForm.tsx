import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAppForm, useAsyncBusy } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import {
  AuthFormField,
  ButtonSize,
  ButtonVariant,
  IconSize,
  IconTone,
  LabelVariant,
  LoginFlowMode,
  ToastVariant,
  VerificationPurpose,
} from '#shared/types';
import { loginFormSchema } from '#shared/schemas/auth';
import { Button, Form, Icon, IconButton, InputField, FormErrorBanner, Row, Stack } from '#shared/ui';
import { useEmailVerificationCode } from './useEmailVerificationCode';
import { useAuth } from '../store/useAuth';
import { QuickTestUsersSwitcher } from './QuickTestUsersSwitcher';
import { SendVerificationCodeRow } from './SendVerificationCodeRow';

const LOGIN_SUBMIT_LABELS: Record<LoginFlowMode, string> = {
  [LoginFlowMode.PASSWORD]: 'Sign In',
  [LoginFlowMode.EMAIL_CODE]: 'Verify & Sign In',
};

export interface LoginFormProps {
  initialEmail?: string;
  onSuccess: () => void | Promise<void>;
  onForgotPassword?: (email: string) => void;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
  onSubmitLabelChange?: (label: string) => void;
  suppressSuccessToast?: boolean;
}

export function LoginForm({
  initialEmail = '',
  onSuccess,
  onForgotPassword,
  formId,
  onSubmittingChange,
  onSubmitLabelChange,
  suppressSuccessToast = false,
}: LoginFormProps) {
  const loginWithEmail = useAuth((s) => s.loginWithEmail);
  const loginWithCode = useAuth((s) => s.loginWithCode);
  const triggerToast = useToast((s) => s.triggerToast);

  const [showPassword, setShowPassword] = useState(false);
  const { isBusy: isQuickSigningIn, run: runQuickSignIn } = useAsyncBusy();
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const {
    sendingCode,
    codeSent,
    resendCooldown,
    sendCode,
    reset: resetVerificationCode,
  } = useEmailVerificationCode({
    purpose: VerificationPurpose.LOGIN_CODE,
    sentToastTitle: 'Sign-in code sent ✉️',
    getSentToastDescription: (email) => `If an account exists for ${email}, we sent a 6-digit code.`,
    errorFallback: 'Failed to send verification code',
  });

  const form = useAppForm({
    schema: loginFormSchema,
    defaultValues: {
      mode: LoginFlowMode.PASSWORD,
      email: initialEmail,
      password: '',
      verificationCode: '',
    },
    disabled: isQuickSigningIn || sendingCode,
  });

  const { isSubmitting, isDisabled } = form;
  const mode = form.useFieldValue('mode');
  const isCodeFlow = mode === LoginFlowMode.EMAIL_CODE;

  useEffect(() => {
    onSubmitLabelChange?.(LOGIN_SUBMIT_LABELS[mode]);
  }, [mode, onSubmitLabelChange]);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting || isQuickSigningIn || sendingCode);
  }, [isSubmitting, isQuickSigningIn, sendingCode, onSubmittingChange]);

  const handleAuthError = (res: { field?: AuthFormField; error?: string }) => {
    const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
    const message = res.error || 'Authentication failed';
    if (targetField === AuthFormField.EMAIL) {
      form.setError('email', { message });
    } else if (targetField === AuthFormField.CODE) {
      form.setError('verificationCode', { message });
    } else if (targetField === AuthFormField.PASSWORD) {
      form.setError('password', { message });
    } else {
      setGeneralError(message);
    }
    triggerToast('Authentication failed', message, ToastVariant.ERROR);
  };

  const actionSwitchMode = (nextMode: LoginFlowMode) => () => {
    setGeneralError(undefined);
    resetVerificationCode();
    form.setValue('mode', nextMode);
    form.resetDependentFields({ password: '', verificationCode: '' });
  };

  const actionOpenForgotPassword = () => {
    onForgotPassword?.(form.getValue('email').trim());
  };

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

  const actionSelectTestUser = async (label: string, testEmail: string, testPassword: string) => {
    form.setValue('mode', LoginFlowMode.PASSWORD);
    form.setValue('email', testEmail);
    form.setValue('password', testPassword);
    form.clearErrors();
    setGeneralError(undefined);

    await runQuickSignIn(async () => {
      const res = await loginWithEmail(testEmail, testPassword);
      if (!res.ok) {
        handleAuthError(res);
        return;
      }

      if (!suppressSuccessToast) {
        triggerToast(`Signed in as ${label}! 🌙`, 'Welcome to Tonight.', ToastVariant.SUCCESS);
      }
      await onSuccess();
    });
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    const res =
      data.mode === LoginFlowMode.EMAIL_CODE
        ? await loginWithCode(data.email, data.verificationCode)
        : await loginWithEmail(data.email, data.password);

    if (!res.ok) {
      handleAuthError(res);
      return;
    }

    if (!suppressSuccessToast) {
      triggerToast('Signed in successfully! 🌙', 'Welcome back to Tonight.', ToastVariant.SUCCESS);
    }
    await onSuccess();
  });

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      {import.meta.env.ENABLE_QUICK_LOGIN && (
        <QuickTestUsersSwitcher onSelectUser={actionSelectTestUser} disabled={isDisabled} />
      )}

      <Stack sm>
        <InputField
          {...form.getField('email')}
          type="email"
          label="Email"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={Mail} size={IconSize.MD} tone={IconTone.MUTED} />}
          placeholder="e.g. your@email.com"
        />
        {isCodeFlow && (
          <SendVerificationCodeRow
            emailStore={form.getFieldStore('email')}
            codeSent={codeSent}
            sendingCode={sendingCode}
            resendCooldown={resendCooldown}
            disabled={isDisabled}
            onSendCode={actionSendCode}
            idleHint="Get 6-digit email code"
            sentHint="If an account exists, a code was sent."
          />
        )}
      </Stack>

      {isCodeFlow ? (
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
      ) : (
        <InputField
          {...form.getField('password')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          label="Password"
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
      )}

      <Row between wrap xs>
        {isCodeFlow ? (
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            compact
            disabled={isDisabled}
            onClick={actionSwitchMode(LoginFlowMode.PASSWORD)}
          >
            Use password instead
          </Button>
        ) : (
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            compact
            disabled={isDisabled}
            onClick={actionSwitchMode(LoginFlowMode.EMAIL_CODE)}
            leftIcon={<Icon icon={KeyRound} size={IconSize.XS} />}
          >
            Sign in with email code
          </Button>
        )}
        {onForgotPassword && (
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            compact
            disabled={isDisabled}
            onClick={actionOpenForgotPassword}
          >
            Forgot password?
          </Button>
        )}
      </Row>

      <FormErrorBanner message={generalError} />
    </Form>
  );
}
