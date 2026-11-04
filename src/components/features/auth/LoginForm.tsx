import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth, useToast, useActivities, useAppForm } from '#shared/hooks';
import { AuthFormField, ToastVariant, LabelVariant } from '#shared/types';
import { loginUserSchema } from '#shared/schemas/validation';
import { Form, InputField, FormErrorBanner } from '#shared/ui';
import { QuickTestUsersSwitcher } from './QuickTestUsersSwitcher';

export interface LoginFormProps {
  onSuccess: () => void;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function LoginForm({
  onSuccess,
  formId,
  onSubmittingChange,
}: LoginFormProps) {
  const { loginWithEmail } = useAuth();
  const { triggerToast } = useToast();
  const { refreshActivities } = useActivities();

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

  const actionSelectTestUser = async (num: number, testEmail: string) => {
    form.setValue('email', testEmail);
    form.setValue('password', 'password1');
    form.clearErrors();
    setGeneralError(undefined);
    setIsQuickSigningIn(true);

    const res = await loginWithEmail(testEmail, 'password1');
    setIsQuickSigningIn(false);
    if (!res.success) {
      handleAuthError(res);
      return;
    }

    triggerToast(`Signed in as User ${num}! 🌙`, 'Welcome to Tonight.', ToastVariant.SUCCESS);
    onSuccess();
    await refreshActivities();
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    const res = await loginWithEmail(data.email.trim(), data.password.trim());
    if (!res.success) {
      handleAuthError(res);
      return;
    }

    triggerToast('Signed in successfully! 🌙', 'Welcome back to Tonight.', ToastVariant.SUCCESS);
    onSuccess();
    await refreshActivities();
  });

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      {/* Quick Test Users Autofill Pills */}
      <QuickTestUsersSwitcher
        onSelectUser={actionSelectTestUser}
        disabled={isDisabled}
      />

      {/* Email Field with direct spread */}
      <div>
        <InputField
          type="email"
          label="Email"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Mail className="h-4 w-4 text-zinc-500" />}
          placeholder="e.g. your@email.com"
          {...form.getField('email')}
        />
      </div>

      {/* Password Field with direct spread */}
      <div>
        <InputField
          type={showPassword ? 'text' : 'password'}
          label="Password"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Lock className="h-4 w-4 text-zinc-500" />}
          rightElement={
            <button
              type="button"
              onClick={actionToggleShowPassword}
              tabIndex={-1}
              className="text-zinc-500 hover:text-zinc-300 p-1 focus:outline-none transition-colors"
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          placeholder=""
          {...form.getField('password')}
        />
      </div>

      {/* General Form Error Alert */}
      <FormErrorBanner message={generalError} />
    </Form>
  );
}
