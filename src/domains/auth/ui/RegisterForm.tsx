import React, { useState, useEffect } from 'react';
import { Mail, Lock, ShieldCheck, User as UserIcon, Sparkles, Eye, EyeOff, MapPin } from 'lucide-react';
import { useAppForm, useFormFieldValue } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { authApi } from '../services/authApi';
import { useAuth } from '../store/useAuth';
import { useRegistrationCitySearch } from '../state/useRegistrationCitySearch';
import { resolveAuthError } from '../utils/authErrors';
import {
  AuthFormField,
  CityOption,
  VerificationPurpose,
  ToastVariant,
  TOAST_TIMING,
  ButtonVariant,
  ButtonSize,
  LabelVariant,
  NoticeVariant,
  IconSize,
  IconTone,
  type FormFieldStore,
} from '#shared/types';
import { registerFormSchema } from '#shared/schemas/auth';
import {
  Autocomplete,
  Form,
  Icon,
  InputField,
  Button,
  IconButton,
  Toggle,
  FormErrorBanner,
  Notice,
  Row,
  Stack,
} from '#shared/ui';
import { PasswordStrengthChecklist } from './PasswordStrengthChecklist';

function getCityOptionKey(option: CityOption): string {
  return `${option.city}|${option.region}|${option.country}|${option.lat ?? ''}|${option.lng ?? ''}`;
}

function getCityDisplayValue(option: CityOption): string {
  return option.displayName;
}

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
    <Row between>
      <span className="text-body-muted">
        {codeSent ? 'Verification code sent to email.' : 'Step 1: Get 6-digit verification code'}
      </span>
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

export interface RegisterFormProps {
  onSuccess: () => void | Promise<void>;
  formId?: string;
  onSubmittingChange?: (submitting: boolean) => void;
  suppressSuccessToast?: boolean;
}

export function RegisterForm({
  onSuccess,
  formId,
  onSubmittingChange,
  suppressSuccessToast = false,
}: RegisterFormProps) {
  const registerWithEmail = useAuth((s) => s.registerWithEmail);
  const triggerToast = useToast((s) => s.triggerToast);

  const [showPassword, setShowPassword] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string | undefined>(undefined);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [selectedCityOption, setSelectedCityOption] = useState<CityOption | undefined>(undefined);

  const form = useAppForm({
    schema: registerFormSchema,
    defaultValues: {
      email: '',
      password: '',
      verificationCode: '',
      city: '',
      displayName: '',
      alias: '',
      useAlias: true,
    },
    disabled: sendingCode,
  });

  const { isSubmitting, isDisabled } = form;
  const useAlias = form.useFieldValue('useAlias');
  const cityInput = form.useFieldValue('city');
  const cityField = form.getField('city');

  const {
    options: cityOptions,
    isLoadingOptions: isLoadingCityOptions,
    searchError: citySearchError,
    refetchOptions: refetchCityOptions,
  } = useRegistrationCitySearch(cityInput, isCityDropdownOpen);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  // 60-second cooldown timer countdown
  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }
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

    const res = await authApi.sendVerificationCode(cleanEmail, VerificationPurpose.REGISTER);
    if (!res.ok) {
      const resolved = resolveAuthError(res.error, 'Network error sending verification code');
      form.setError('email', { message: resolved.message || 'Failed to send verification code' });
      triggerToast(
        'Could not send code',
        resolved.message || 'Failed to deliver verification code.',
        ToastVariant.ERROR,
      );
      if (res.error.data?.retryAfter) {
        setResendCooldown(res.error.data.retryAfter);
      }
    } else {
      setCodeSent(true);
      setResendCooldown(60);
      if (res.data.deliveryWarning) {
        setDeliveryNotice(res.data.deliveryWarning);
      }
      triggerToast('Verification code sent! ✉️', `Check ${cleanEmail} for your 6-digit code`, ToastVariant.INFO, {
        duration: TOAST_TIMING.PERSISTENT_NOTICE,
      });
    }
    setSendingCode(false);
  };

  const actionCityInputChange = (val: string) => {
    cityField.onChange(val);
    if (selectedCityOption && selectedCityOption.displayName !== val) {
      setSelectedCityOption(undefined);
    }
  };

  const actionSelectCity = (option: CityOption) => {
    setSelectedCityOption(option);
    cityField.onChange(option.displayName);
    form.clearErrors('city');
  };

  const actionCityDropdownOpenChange = (open: boolean) => {
    setIsCityDropdownOpen(open);
  };

  const actionRetryCitySearch = () => {
    refetchCityOptions();
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    if (!selectedCityOption || selectedCityOption.lat === undefined || selectedCityOption.lng === undefined) {
      form.setError('city', { message: 'Please choose a verified city from the list' });
      return;
    }

    const res = await registerWithEmail({
      email: data.email.trim(),
      password: data.password.trim(),
      verificationCode: data.verificationCode.trim(),
      displayName: data.displayName?.trim() || undefined,
      alias: data.alias?.trim() || undefined,
      useAlias: data.useAlias ?? true,
      city: selectedCityOption.city,
      cityRegion: selectedCityOption.region,
      cityCountry: selectedCityOption.country,
      cityLat: selectedCityOption.lat,
      cityLng: selectedCityOption.lng,
    });

    if (!res.ok) {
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

    if (!suppressSuccessToast) {
      triggerToast('Account registered & verified! 🌙', 'Welcome! Your email has been verified.', ToastVariant.SUCCESS);
    }
    await onSuccess();
  });

  const actionToggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      {/* Email Field with Verification Trigger */}
      <Stack sm>
        <InputField
          {...form.getField('email')}
          type="email"
          label="Email"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          labelExtra={<span className="text-micro text-accent-content font-medium">Must be verified</span>}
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
        />
      </Stack>

      {/* Verification Code Field with Auto-Derived maxLength={6} */}
      <Stack sm>
        <InputField
          {...form.getField('verificationCode')}
          type="text"
          label="Verification Code (6 Digits)"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={ShieldCheck} size={IconSize.MD} tone={IconTone.MUTED} />}
          placeholder="Enter 6-digit code"
          className="font-mono tracking-widest text-center"
        />
        {deliveryNotice && (
          <Notice variant={NoticeVariant.WARNING} title="Email Delivery Note" compact>
            {deliveryNotice}
          </Notice>
        )}
      </Stack>

      {/* Password Field with Strength Indicator */}
      <Stack sm>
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
        <PasswordStrengthChecklist passwordStore={form.getFieldStore('password')} />
      </Stack>

      {/* Verified Home City Field */}
      <Autocomplete<CityOption>
        {...cityField}
        label="Home City"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        labelExtra={<span className="text-micro text-content-muted">You can change this anytime</span>}
        leftElement={<Icon icon={MapPin} size={IconSize.MD} tone={IconTone.MUTED} />}
        placeholder="Search your city (e.g. Austin, Paris, Tokyo)..."
        options={cityOptions}
        isLoading={isLoadingCityOptions}
        headerLabel={cityInput.trim() ? 'Matching Cities' : 'Active Cities Tonight'}
        searchError={citySearchError}
        onRetrySearch={actionRetryCitySearch}
        emptyStateMessage={
          cityInput.trim()
            ? 'No matching verified cities found. Try another spelling.'
            : 'No active cities tonight yet. Start typing your city to search.'
        }
        isOpen={isCityDropdownOpen}
        onOpenChange={actionCityDropdownOpenChange}
        onInputChange={actionCityInputChange}
        onSelect={actionSelectCity}
        getKey={getCityOptionKey}
        getDisplayValue={getCityDisplayValue}
        selectedOptionKey={selectedCityOption ? getCityOptionKey(selectedCityOption) : undefined}
        renderOption={(option) => {
          const subLabel = option.displayName.startsWith(`${option.city}, `)
            ? option.displayName.slice(option.city.length + 2)
            : option.country;
          return (
            <Row sm className="min-w-0 flex-1">
              <Icon icon={MapPin} size={IconSize.XS} tone={IconTone.MUTED} />
              <span className="truncate font-medium text-content-primary">{option.city}</span>
              {subLabel && <span className="truncate text-caption">{subLabel}</span>}
            </Row>
          );
        }}
      />

      {/* Registration Persona Fields with Auto-Derived maxLength={30} */}
      <InputField
        {...form.getField('displayName')}
        type="text"
        label="Display Name (Unique)"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Icon icon={UserIcon} size={IconSize.MD} tone={IconTone.MUTED} />}
        placeholder="e.g. Alex Rivera (must be unique)"
      />

      <InputField
        {...form.getField('alias')}
        type="text"
        label="Anonymous Alias (Unique)"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Icon icon={Sparkles} size={IconSize.MD} tone={IconTone.MUTED} />}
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
