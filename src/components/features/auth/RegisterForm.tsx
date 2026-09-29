import React, { useState, useEffect } from 'react';
import { Mail, Lock, ShieldCheck, User as UserIcon, Sparkles, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useAuth, useToast, useActivities } from '../../../hooks';
import {
  AuthFormField,
  VerificationPurpose,
  ToastVariant,
  TOAST_TIMING,
} from '../../../types';
import { evaluatePassword } from '../../../utils/passwordPolicy';
import { InputField, Button, ToggleSwitch } from '../../ui';
import { PasswordStrengthChecklist } from './PasswordStrengthChecklist';

export interface RegisterFormProps {
  onSuccess: () => void;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({
  onSuccess,
  formId = 'auth-account-form',
  onSubmittingChange,
}) => {
  const { registerWithEmail, sendVerificationCode } = useAuth();
  const { triggerToast } = useToast();
  const { refreshActivities } = useActivities();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string>();

  const [regDisplayName, setRegDisplayName] = useState('');
  const [regAlias, setRegAlias] = useState('');
  const [regUseAlias, setRegUseAlias] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [touchedCode, setTouchedCode] = useState(false);
  const [touchedDisplayName, setTouchedDisplayName] = useState(false);
  const [touchedAlias, setTouchedAlias] = useState(false);

  const [serverFieldError, setServerFieldError] = useState<{
    field: AuthFormField;
    message: string;
  }>();

  // 60-second cooldown timer countdown
  useEffect(() => {
    if (resendCooldown <= 0) {return;}
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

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
    const evalRes = evaluatePassword(password);
    if (!evalRes.isValid) {
      return evalRes.errorMessage || 'Password does not meet security standards.';
    }
    return undefined;
  };

  const getCodeError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormField.CODE) {return serverFieldError.message;}
    if (!codeSent) {return 'Please click "Send Verification Code" first.';}
    const trimmed = verificationCode.trim();
    if (!trimmed) {return 'Please enter the 6-digit verification code.';}
    if (trimmed.length !== 6) {return 'Verification code must be exactly 6 digits.';}
    return undefined;
  };

  const getDisplayNameError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormField.DISPLAY_NAME) {return serverFieldError.message;}
    if (regDisplayName.trim().length > 30) {return 'Display name must be 30 characters or less.';}
    return undefined;
  };

  const getAliasError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormField.ALIAS) {return serverFieldError.message;}
    if (regAlias.trim().length > 30) {return 'Alias must be 30 characters or less.';}
    return undefined;
  };

  const actionSendCode = async () => {
    const cleanEmail = email.trim();
    setTouchedEmail(true);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setServerFieldError({ field: AuthFormField.EMAIL, message: 'Please enter a valid email address first.' });
      return;
    }

    setServerFieldError(undefined);
    setDeliveryNotice(undefined);
    setSendingCode(true);

    const res = await sendVerificationCode(cleanEmail, VerificationPurpose.REGISTER);
    if (!res.success) {
      setServerFieldError({ field: AuthFormField.EMAIL, message: res.error || 'Failed to send verification code' });
      triggerToast('Could not send code', res.error || 'Failed to deliver verification code.', ToastVariant.ERROR);
      if (res.retryAfter) {
        setResendCooldown(res.retryAfter);
      }
    } else {
      setCodeSent(true);
      setResendCooldown(60);
      if (res.deliveryWarning) {
        setDeliveryNotice(res.deliveryWarning);
      }
      triggerToast(
        'Verification code sent! ✉️',
        `Check ${cleanEmail} for your 6-digit code`,
        ToastVariant.INFO,
        { duration: TOAST_TIMING.PERSISTENT_NOTICE }
      );
    }
    setSendingCode(false);
  };

  const actionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerFieldError(undefined);
    setTouchedEmail(true);
    setTouchedPassword(true);
    setTouchedCode(true);

    const emailErr = getEmailError();
    const passErr = getPasswordError();
    const codeErr = getCodeError();
    const nameErr = getDisplayNameError();
    const aliasErr = getAliasError();

    if (emailErr || passErr || codeErr || nameErr || aliasErr) {
      return;
    }

    setSubmitting(true);
    onSubmittingChange?.(true);

    const res = await registerWithEmail(
      email.trim(),
      password.trim(),
      verificationCode.trim(),
      regDisplayName.trim() || undefined,
      regAlias.trim() || undefined,
      regUseAlias
    );

    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      setServerFieldError({ field: targetField, message: res.error || 'Authentication failed' });
      triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariant.ERROR);
      if (targetField === AuthFormField.EMAIL) {setTouchedEmail(true);}
      else if (targetField === AuthFormField.PASSWORD) {setTouchedPassword(true);}
      else if (targetField === AuthFormField.CODE) {setTouchedCode(true);}
      else if (targetField === AuthFormField.ALIAS) {setTouchedAlias(true);}
      setSubmitting(false);
      onSubmittingChange?.(false);
      return;
    }

    triggerToast('Account registered & verified! 🌙', 'Welcome! Your email has been verified.', ToastVariant.SUCCESS);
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

  const actionBlurCode = () => {
    setTouchedCode(true);
  };

  const actionChangeCode = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVerificationCode(e.target.value.replace(/\D/g, ''));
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

  const actionBlurDisplayName = () => {
    setTouchedDisplayName(true);
  };

  const actionChangeDisplayName = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRegDisplayName(e.target.value);
    setServerFieldError(undefined);
  };

  const actionBlurAlias = () => {
    setTouchedAlias(true);
  };

  const actionChangeAlias = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRegAlias(e.target.value);
    setServerFieldError(undefined);
  };

  const actionToggleUseAlias = (checked: boolean) => {
    setRegUseAlias(checked);
  };

  return (
    <form id={formId} onSubmit={actionSubmit} noValidate className="space-y-3.5">
      {/* Email Field with Verification Trigger */}
      <div>
        <InputField
          id="auth-email-input"
          type="email"
          label="Email"
          labelVariant="uppercase-muted"
          labelExtra={<span className="text-[10px] text-violet-400 font-medium">Must be verified</span>}
          icon={<Mail className="h-4 w-4 text-zinc-500" />}
          value={email}
          onBlur={actionBlurEmail}
          onChange={actionChangeEmail}
          placeholder="e.g. your@email.com"
          error={getEmailError()}
          touched={touchedEmail}
          disabled={submitting}
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[11px] text-zinc-400">
            {codeSent ? 'Verification code sent to email.' : 'Step 1: Get 6-digit verification code'}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={actionSendCode}
            disabled={sendingCode || resendCooldown > 0 || !email.trim() || !email.includes('@')}
            className="!border-violet-500/40 !bg-violet-600/20 text-violet-300 hover:!bg-violet-600/30"
          >
            {sendingCode
              ? 'Sending...'
              : resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : codeSent
              ? 'Resend Code'
              : 'Send Verification Code'}
          </Button>
        </div>
      </div>

      {/* Verification Code Field */}
      <div>
        <InputField
          id="auth-verification-code-input"
          type="text"
          label="Verification Code (6 Digits)"
          labelVariant="uppercase-muted"
          icon={<ShieldCheck className="h-4 w-4 text-zinc-500" />}
          maxLength={6}
          value={verificationCode}
          onBlur={actionBlurCode}
          onChange={actionChangeCode}
          placeholder="Enter 6-digit code"
          className="font-mono tracking-widest text-center"
          error={getCodeError()}
          touched={touchedCode}
          disabled={submitting}
        />
        {deliveryNotice && (
          <div className="mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-[11px] text-amber-200/90 leading-relaxed">
            <p className="font-semibold text-amber-200 mb-0.5">Email Delivery Note</p>
            <p>{deliveryNotice}</p>
          </div>
        )}
      </div>

      {/* Password Field with Strength Indicator */}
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
        <PasswordStrengthChecklist password={password} />
      </div>

      {/* Registration Persona Fields */}
      <InputField
        id="reg-displayname-input"
        type="text"
        label="Display Name (Unique)"
        labelVariant="uppercase-muted"
        labelOptional="Optional"
        icon={<UserIcon className="h-4 w-4 text-zinc-500" />}
        value={regDisplayName}
        onBlur={actionBlurDisplayName}
        onChange={actionChangeDisplayName}
        placeholder="e.g. Alex Rivera (must be unique)"
        maxLength={30}
        error={getDisplayNameError()}
        touched={touchedDisplayName}
        disabled={submitting}
      />

      <InputField
        id="reg-alias-input"
        type="text"
        label="Anonymous Alias (Unique)"
        labelVariant="uppercase-muted"
        labelOptional="Optional"
        icon={<Sparkles className="h-4 w-4 text-zinc-500" />}
        value={regAlias}
        onBlur={actionBlurAlias}
        onChange={actionChangeAlias}
        placeholder="Leave empty for unique random persona"
        maxLength={30}
        error={getAliasError()}
        touched={touchedAlias}
        disabled={submitting}
      />

      <ToggleSwitch
        checked={regUseAlias}
        onChange={actionToggleUseAlias}
        label="Start with Alias Active"
        description={regUseAlias ? 'Posts will be anonymous' : 'Posts will use your display name'}
        activeText="Alias ON"
        inactiveText="Alias OFF"
        disabled={submitting}
      />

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
