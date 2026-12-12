import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAppForm } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { useAuth } from '../store/useAuth';
import {
  AuthFormField,
  ButtonSize,
  ButtonVariant,
  IconSize,
  IconTone,
  ToastVariant,
  LabelVariant,
} from '#shared/types';
import { loginUserSchema } from '#shared/schemas/auth';
import { Form, Icon, IconButton, InputField, FormErrorBanner } from '#shared/ui';
import { QuickTestUsersSwitcher } from './QuickTestUsersSwitcher';

export interface LoginFormProps {
  onSuccess: () => void | Promise<void>;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
  suppressSuccessToast?: boolean;
}

export function LoginForm({ onSuccess, formId, onSubmittingChange, suppressSuccessToast = false }: LoginFormProps) {
  const loginWithEmail = useAuth((s) => s.loginWithEmail);
  const triggerToast = useToast((s) => s.triggerToast);

  const [showPassword, setShowPassword] = useState(false);
  const [isQuickSigningIn, setIsQuickSigningIn] = useState(false);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const form = useAppForm({
    schema: loginUserSchema,
    defaultValues: {
      email: '',
      password: '',
    },
    disabled: isQuickSigningIn,
  });

  const { isSubmitting, isDisabled } = form;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting || isQuickSigningIn);
  }, [isSubmitting, isQuickSigningIn, onSubmittingChange]);

  const handleAuthError = (res: { field?: AuthFormField; error?: string }) => {
    const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
    if (targetField === AuthFormField.EMAIL) {
      form.setError('email', { message: res.error || 'Invalid email address' });
    } else if (targetField === AuthFormField.PASSWORD) {
      form.setError('password', { message: res.error || 'Incorrect password' });
    } else {
      setGeneralError(res.error || 'Authentication failed');
    }
    triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariant.ERROR);
  };

  const actionSelectTestUser = async (label: string, testEmail: string, testPassword: string) => {
    form.setValue('email', testEmail);
    form.setValue('password', testPassword);
    form.clearErrors();
    setGeneralError(undefined);
    setIsQuickSigningIn(true);

    try {
      const res = await loginWithEmail(testEmail, testPassword);
      if (!res.ok) {
        handleAuthError(res);
        return;
      }

      if (!suppressSuccessToast) {
        triggerToast(`Signed in as ${label}! 🌙`, 'Welcome to Tonight.', ToastVariant.SUCCESS);
      }
      await onSuccess();
    } finally {
      setIsQuickSigningIn(false);
    }
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    const res = await loginWithEmail(data.email.trim(), data.password.trim());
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
      {/* Quick Test Users Autofill Pills (local & development only; stripped from production builds) */}
      {import.meta.env.ENABLE_QUICK_LOGIN && (
        <QuickTestUsersSwitcher onSelectUser={actionSelectTestUser} disabled={isDisabled} />
      )}

      {/* Email Field with direct spread */}
      <InputField
        {...form.getField('email')}
        type="email"
        label="Email"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Icon icon={Mail} size={IconSize.MD} tone={IconTone.MUTED} />}
        placeholder="e.g. your@email.com"
      />

      {/* Password Field with direct spread */}
      <InputField
        {...form.getField('password')}
        type={showPassword ? 'text' : 'password'}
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

      {/* General Form Error Alert */}
      <FormErrorBanner message={generalError} />
    </Form>
  );
}
