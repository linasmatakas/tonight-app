import React, { useState, useEffect } from 'react';
import { Mail, Lock, ShieldCheck, User as UserIcon, Sparkles, Eye, EyeOff } from 'lucide-react';
import { useAuth, useToast, useActivities, useAppForm, useFormFieldValue } from '#shared/hooks';
import {
  AuthFormField,
  VerificationPurpose,
  ToastVariant,
  TOAST_TIMING,
  ButtonVariant,
  ButtonSize,
  LabelVariant,
  type FormFieldStore,
} from '#shared/types';
import { registerUserSchema } from '#shared/schemas/validation';
import {
  Form,
  InputField,
  Button,
  Toggle,
  FormErrorBanner,
} from '#shared/ui';
import { PasswordStrengthChecklist } from './PasswordStrengthChecklist';

interface SendVerificationCodeRowProps {
  emailStore: FormFieldStore<string>;
  codeSent: boolean;
  sendingCode: boolean;
  resendCooldown: number;
  disabled: boolean;
  onSendCode: () => void;
}

function SendVerificationCodeRow({
  emailStore,
  codeSent,
  sendingCode,
  resendCooldown,
  disabled,
  onSendCode,
}: SendVerificationCodeRowProps) {
  const email = useFormFieldValue(emailStore);
  return (
    <div className="mt-2 flex items-center justify-between">
      <span className="text-[11px] text-zinc-400">
        {codeSent ? 'Verification code sent to email.' : 'Step 1: Get 6-digit verification code'}
      </span>
      <Button
        type="button"
        variant={ButtonVariant.SECONDARY}
        size={ButtonSize.XS}
        onClick={onSendCode}
        disabled={disabled || resendCooldown > 0 || !email.trim()}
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
  );
}

export interface RegisterFormProps {
  onSuccess: () => void;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function RegisterForm({
  onSuccess,
  formId,
  onSubmittingChange,
}: RegisterFormProps) {
  const { registerWithEmail, sendVerificationCode } = useAuth();
  const { triggerToast } = useToast();
  const { refreshActivities } = useActivities();

  const [showPassword, setShowPassword] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string | undefined>(undefined);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const form = useAppForm({
    schema: registerUserSchema,
    defaultValues: {
      email: '',
      password: '',
      verificationCode: '',
      displayName: '',
      alias: '',
      useAlias: true,
    },
    disabled: sendingCode,
  });

  const { isSubmitting, isDisabled } = form;
  const useAlias = form.useFieldValue('useAlias');

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  // 60-second cooldown timer countdown
  useEffect(() => {
    if (resendCooldown <= 0) {return;}
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const actionSendCode = async () => {
    const cleanEmail = form.getValue('email').trim();
    const isEmailValid = await form.trigger('email');
    if (!cleanEmail || !isEmailValid) {
      return;
    }

    setGeneralError(undefined);
    setDeliveryNotice(undefined);
    setSendingCode(true);

    const res = await sendVerificationCode(cleanEmail, VerificationPurpose.REGISTER);
    if (!res.success) {
      form.setError('email', { message: res.error || 'Failed to send verification code' });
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

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    const res = await registerWithEmail(
      data.email.trim(),
      data.password.trim(),
      data.verificationCode.trim(),
      data.displayName?.trim() || undefined,
      data.alias?.trim() || undefined,
      data.useAlias ?? true
    );

    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      if (targetField === AuthFormField.EMAIL) {
        form.setError('email', { message: res.error || 'Invalid email address' });
      } else if (targetField === AuthFormField.PASSWORD) {
        form.setError('password', { message: res.error || 'Password does not meet requirements' });
      } else if (targetField === AuthFormField.CODE) {
        form.setError('verificationCode', { message: res.error || 'Invalid verification code' });
      } else if (targetField === AuthFormField.ALIAS) {
        form.setError('alias', { message: res.error || 'Alias conflict' });
      } else if (targetField === AuthFormField.DISPLAY_NAME) {
        form.setError('displayName', { message: res.error || 'Display name conflict' });
      } else {
        setGeneralError(res.error || 'Authentication failed');
      }
      triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariant.ERROR);
      return;
    }

    triggerToast('Account registered & verified! 🌙', 'Welcome! Your email has been verified.', ToastVariant.SUCCESS);
    onSuccess();
    await refreshActivities();
  });

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      {/* Email Field with Verification Trigger */}
      <div>
        <InputField
          {...form.getField('email')}
          type="email"
          label="Email"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          labelExtra={<span className="text-[10px] text-violet-400 font-medium">Must be verified</span>}
          leftElement={<Mail className="h-4 w-4 text-zinc-500" />}
          placeholder="e.g. your@email.com"
        />
        <SendVerificationCodeRow
          emailStore={form.getFieldStore('email')}
          codeSent={codeSent}
          sendingCode={sendingCode}
          resendCooldown={resendCooldown}
          disabled={isDisabled}
          onSendCode={actionSendCode}
        />
      </div>

      {/* Verification Code Field with Auto-Derived maxLength={6} */}
      <div>
        <InputField
          {...form.getField('verificationCode')}
          type="text"
          label="Verification Code (6 Digits)"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<ShieldCheck className="h-4 w-4 text-zinc-500" />}
          placeholder="Enter 6-digit code"
          className="font-mono tracking-widest text-center"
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
          {...form.getField('password')}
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
        />
        <PasswordStrengthChecklist passwordStore={form.getFieldStore('password')} />
      </div>

      {/* Registration Persona Fields with Auto-Derived maxLength={30} */}
      <InputField
        {...form.getField('displayName')}
        type="text"
        label="Display Name (Unique)"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<UserIcon className="h-4 w-4 text-zinc-500" />}
        placeholder="e.g. Alex Rivera (must be unique)"
      />

      <InputField
        {...form.getField('alias')}
        type="text"
        label="Anonymous Alias (Unique)"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Sparkles className="h-4 w-4 text-zinc-500" />}
        placeholder="Leave empty for unique random persona"
      />

      {/* Universal Toggle Field Binding */}
      <Toggle
        {...form.getField('useAlias')}
        label="Start with Alias Active"
        hint={useAlias ? 'Posts will be anonymous' : 'Posts will use your display name'}
        activeText="Alias ON"
        inactiveText="Alias OFF"
      />

      {/* General Form Error Alert */}
      <FormErrorBanner message={generalError} />
    </Form>
  );
}
