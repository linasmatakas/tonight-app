import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useAuth, useToast, useActivities } from '../../../hooks';
import { AuthFormField, ToastVariant } from '../../../types';
import { InputField } from '../../ui';
import { QuickTestUsersSwitcher } from './QuickTestUsersSwitcher';

export interface LoginFormProps {
  onSuccess: () => void;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccess,
  formId = 'auth-account-form',
  onSubmittingChange,
}) => {
  const { loginWithEmail } = useAuth();
  const { triggerToast } = useToast();
  const { refreshActivities } = useActivities();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [serverFieldError, setServerFieldError] = useState<{
    field: AuthFormField;
    message: string;
  }>();

  const getEmailError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormField.EMAIL) {return serverFieldError.message;}
    const trimmed = email.trim();
    if (!trimmed) {return 'Please enter your email address.';}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Please enter a valid email address (e.g. name@example.com).';
    }
    return undefined;
  };

  const getPasswordError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormField.PASSWORD) {return serverFieldError.message;}
    if (!password) {return 'Please enter your password.';}
    return undefined;
  };

  const actionSelectTestUser = async (num: number, testEmail: string) => {
    setEmail(testEmail);
    setPassword('password1');
    setServerFieldError(undefined);
    setTouchedEmail(false);
    setTouchedPassword(false);

    setSubmitting(true);
    onSubmittingChange?.(true);

    const res = await loginWithEmail(testEmail, 'password1');
    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      setServerFieldError({ field: targetField, message: res.error || 'Authentication failed' });
      triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariant.ERROR);
      setSubmitting(false);
      onSubmittingChange?.(false);
      return;
    }

    triggerToast(`Signed in as User ${num}! 🌙`, 'Welcome to Tonight.', ToastVariant.SUCCESS);
    setSubmitting(false);
    onSubmittingChange?.(false);
    onSuccess();
    await refreshActivities();
  };

  const actionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerFieldError(undefined);
    setTouchedEmail(true);
    setTouchedPassword(true);

    const emailErr = getEmailError();
    const passErr = getPasswordError();
    if (emailErr || passErr) {
      return;
    }

    setSubmitting(true);
    onSubmittingChange?.(true);

    const res = await loginWithEmail(email.trim(), password.trim());
    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      setServerFieldError({ field: targetField, message: res.error || 'Authentication failed' });
      triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariant.ERROR);
      if (targetField === AuthFormField.EMAIL) {setTouchedEmail(true);}
      else if (targetField === AuthFormField.PASSWORD) {setTouchedPassword(true);}
      setSubmitting(false);
      onSubmittingChange?.(false);
      return;
    }

    triggerToast('Signed in successfully! 🌙', 'Welcome back to Tonight.', ToastVariant.SUCCESS);
    setSubmitting(false);
    onSubmittingChange?.(false);
    onSuccess();
    await refreshActivities();
  };

  const actionBlurEmail = () => {
    setTouchedEmail(true);
  };

  const actionChangeEmail = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setServerFieldError(undefined);
  };

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  const actionBlurPassword = () => {
    setTouchedPassword(true);
  };

  const actionChangePassword = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setServerFieldError(undefined);
  };

  return (
    <form id={formId} onSubmit={actionSubmit} noValidate className="space-y-3.5">
      {/* Quick Test Users Autofill Pills */}
      <QuickTestUsersSwitcher
        onSelectUser={actionSelectTestUser}
        disabled={submitting}
      />

      {/* Email Field */}
      <div>
        <InputField
          id="auth-email-input"
          type="email"
          label="Email"
          labelVariant="uppercase-muted"
          icon={<Mail className="h-4 w-4 text-zinc-500" />}
          value={email}
          onBlur={actionBlurEmail}
          onChange={actionChangeEmail}
          placeholder="e.g. your@email.com"
          error={getEmailError()}
          touched={touchedEmail}
          disabled={submitting}
        />
      </div>

      {/* Password Field */}
      <div>
        <InputField
          id="auth-password-input"
          type={showPassword ? 'text' : 'password'}
          label="Password"
          labelVariant="uppercase-muted"
          icon={<Lock className="h-4 w-4 text-zinc-500" />}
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
          value={password}
          onBlur={actionBlurPassword}
          onChange={actionChangePassword}
          placeholder=""
          error={getPasswordError()}
          touched={touchedPassword}
          disabled={submitting}
        />
      </div>

      {/* General Form Error Alert */}
      {serverFieldError?.field === AuthFormField.GENERAL && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-300 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{serverFieldError.message}</span>
        </div>
      )}
    </form>
  );
};
