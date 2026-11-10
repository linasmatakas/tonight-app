import React, { useState, useEffect } from 'react';
import {
  LogOut,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  User as UserIcon,
  RefreshCw,
} from 'lucide-react';
import { useAuth, useToast, useActivities, useAppForm, useFormFieldValue } from '#shared/hooks';
import {
  AuthFormField,
  VerificationPurpose,
  ToastVariant,
  TOAST_TIMING,
  ButtonVariant,
  ButtonSize,
  LabelVariant,
  LabelSize,
  LabelAsTag,
  BadgeVariant,
  BadgeSize,
  AvatarSize,
  AvatarColor,
  type FormFieldStore,
} from '#shared/types';
import { updateProfileSchema } from '#shared/schemas/validation';
import {
  Form,
  Button,
  InputField,
  Label,
  Toggle,
  Badge,
  Avatar,
  FormErrorBanner,
} from '#shared/ui';

export interface UserProfileViewProps {
  onLoggedOut: () => void;
  formId?: string;
  onSavingChange?: (saving: boolean) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ProfileIdentityCardProps {
  displayNameStore: FormFieldStore<string | undefined>;
  aliasStore: FormFieldStore<string>;
  useAliasStore: FormFieldStore<boolean | undefined>;
  fallbackDisplayName?: string;
  fallbackAlias?: string;
  fallbackEmailPrefix?: string;
  avatarColor?: AvatarColor;
  disabled?: boolean;
  onLogout: () => void;
}

function ProfileIdentityCard({
  displayNameStore,
  aliasStore,
  useAliasStore,
  fallbackDisplayName,
  fallbackAlias,
  fallbackEmailPrefix,
  avatarColor,
  disabled,
  onLogout,
}: ProfileIdentityCardProps) {
  const displayName = useFormFieldValue(displayNameStore);
  const anonymousAlias = useFormFieldValue(aliasStore);
  const useAlias = useFormFieldValue(useAliasStore);

  const isAliasActive = useAlias !== false;
  const currentPostingName = isAliasActive
    ? anonymousAlias || fallbackAlias
    : displayName || fallbackDisplayName || fallbackEmailPrefix;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            name={currentPostingName || 'Member'}
            color={avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.LG}
            isAnonymous={isAliasActive}
          />
          <div>
            <div className="flex items-center gap-2">
              <Label as={LabelAsTag.SPAN} variant={LabelVariant.MUTED} size={LabelSize.XS}>Posting As:</Label>
              <Badge
                variant={isAliasActive ? BadgeVariant.INDIGO : BadgeVariant.EMERALD}
                size={BadgeSize.XS}
              >
                {isAliasActive ? 'Anonymous Alias Active' : 'Display Name Active'}
              </Badge>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              {currentPostingName}
            </h3>
          </div>
        </div>

        <Button
          type="button"
          variant={ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          onClick={onLogout}
          disabled={disabled}
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
          className="!border-zinc-800 !bg-zinc-900 !text-rose-400 hover:!bg-rose-500/10 hover:!text-rose-300 transition"
          title="Switch to guest or another account"
        >
          <span className="hidden sm:inline">Log Out</span>
        </Button>
      </div>
    </div>
  );
}

export function UserProfileView({
  onLoggedOut,
  formId,
  onSavingChange,
  onDirtyChange,
}: UserProfileViewProps) {
  const {
    user,
    sendVerificationCode,
    verifyEmailCode,
    updateProfile,
    logout,
    regenerateAlias,
  } = useAuth();
  const { triggerToast } = useToast();
  const { refreshActivities } = useActivities();

  // Success message and general server errors
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | undefined>(undefined);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  // Verification state for unverified accounts
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string | undefined>(undefined);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  const form = useAppForm({
    schema: updateProfileSchema,
    defaultValues: {
      displayName: user?.displayName || '',
      anonymousAlias: user?.anonymousAlias || '',
      useAlias: user?.useAlias !== false,
    },
    disabled: sendingCode || isVerifyingCode,
  });

  const { isSubmitting, isDisabled } = form;
  const isDirty = form.useDirty();
  const useAlias = form.useFieldValue('useAlias');

  // 60-second cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) {return;}
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    onSavingChange?.(isSubmitting);
  }, [isSubmitting, onSavingChange]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const actionSendVerification = async () => {
    if (!user?.email) {return;}
    setSendingCode(true);
    setGeneralError(undefined);
    setDeliveryNotice(undefined);

    const res = await sendVerificationCode(user.email, VerificationPurpose.VERIFY);
    if (!res.success) {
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
        `Check ${user.email} for your 6-digit code`,
        ToastVariant.INFO,
        { duration: TOAST_TIMING.PERSISTENT_NOTICE }
      );
    }
    setSendingCode(false);
  };

  const actionVerifyExistingEmail = async () => {
    if (!user?.email || !verificationCode.trim()) {
      setGeneralError('Please enter your 6-digit verification code.');
      return;
    }
    setIsVerifyingCode(true);
    setGeneralError(undefined);

    const res = await verifyEmailCode(user.email, verificationCode.trim());
    if (!res.success) {
      setGeneralError(res.error || 'Verification code failed');
      triggerToast('Verification failed', res.error || 'Invalid or expired code', ToastVariant.ERROR);
    } else {
      triggerToast('Email verified! ✅', 'Your account is now verified.', ToastVariant.SUCCESS);
      setVerificationCode('');
      setCodeSent(false);
      setDeliveryNotice(undefined);
    }
    setIsVerifyingCode(false);
  };

  const actionSaveProfile = form.handleSubmit(async (data) => {
    setGeneralError(undefined);
    setProfileSuccessMsg(undefined);

    const res = await updateProfile({
      displayName: data.displayName?.trim() || undefined,
      anonymousAlias: data.anonymousAlias.trim(),
      useAlias: data.useAlias !== false,
    });

    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      if (targetField === AuthFormField.DISPLAY_NAME) {
        form.setError('displayName', { message: res.error || 'Display name conflict' });
      } else if (targetField === AuthFormField.ALIAS) {
        form.setError('anonymousAlias', { message: res.error || 'Alias conflict' });
      } else {
        setGeneralError(res.error || 'Failed to update profile.');
      }
      triggerToast('Could not save profile', res.error || 'Failed to update profile.', ToastVariant.ERROR);
    } else {
      form.reset(data);
      setProfileSuccessMsg('Profile updated! Names and historic posts synchronized.');
      triggerToast('Profile saved! ✨', 'Updated identity and refreshed activities.', ToastVariant.SUCCESS);
      await refreshActivities();
    }
  });

  const actionRerollAlias = async () => {
    form.clearErrors('anonymousAlias');
    const newAlias = await regenerateAlias();
    if (newAlias) {
      form.setValue('anonymousAlias', newAlias);
      triggerToast('Generated new unique alias! ✨', newAlias, ToastVariant.SUCCESS);
      await refreshActivities();
    } else {
      triggerToast('Could not roll alias', 'Failed to generate a new alias. Please try again.', ToastVariant.ERROR);
    }
  };

  const actionLogout = () => {
    logout();
    onLoggedOut();
    triggerToast('Logged out', 'Switched to guest session.', ToastVariant.INFO);
  };

  const actionChangeVerificationCode = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVerificationCode(e.target.value.replace(/\D/g, ''));
  };

  return (
    <Form id={formId} onSubmit={actionSaveProfile}>
      {profileSuccessMsg && (
        <div className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          <span>{profileSuccessMsg}</span>
        </div>
      )}

      <FormErrorBanner message={generalError} />

      {/* Identity Status Card */}
      <ProfileIdentityCard
        displayNameStore={form.getFieldStore('displayName')}
        aliasStore={form.getFieldStore('anonymousAlias')}
        useAliasStore={form.getFieldStore('useAlias')}
        fallbackDisplayName={user?.displayName}
        fallbackAlias={user?.anonymousAlias}
        fallbackEmailPrefix={user?.email?.split('@')[0]}
        avatarColor={user?.avatarColor}
        disabled={isDisabled}
        onLogout={actionLogout}
      />

      {/* Profile Editing Form Fields */}
      <div className="space-y-3.5">
        {/* Account Email & Verification Status */}
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Label as={LabelAsTag.SPAN} variant={LabelVariant.SECONDARY} size={LabelSize.XS}>Account Email</Label>
                {user?.isEmailVerified ? (
                  <Badge variant={BadgeVariant.EMERALD} size={BadgeSize.XS} leftIcon={<CheckCircle2 className="h-3 w-3" />}>
                    Verified
                  </Badge>
                ) : (
                  <Badge variant={BadgeVariant.AMBER} size={BadgeSize.XS} leftIcon={<AlertTriangle className="h-3 w-3" />}>
                    Unverified
                  </Badge>
                )}
              </div>
              <p className="text-xs text-zinc-300 mt-1 font-mono">{user?.email}</p>
            </div>
            {!user?.isEmailVerified && (
              <Button
                type="button"
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                onClick={actionSendVerification}
                disabled={isDisabled || resendCooldown > 0}
              >
                {sendingCode
                  ? 'Sending...'
                  : resendCooldown > 0
                  ? `Wait ${resendCooldown}s`
                  : 'Verify Email'}
              </Button>
            )}
          </div>

          {/* Inline verification code input for unverified accounts */}
          {!user?.isEmailVerified && codeSent && (
            <div className="mt-3 pt-3 border-t border-zinc-800/80">
              <Label as={LabelAsTag.SPAN} variant={LabelVariant.DEFAULT} size={LabelSize.XS} className="block mb-1.5 font-medium">
                Enter the 6-digit code sent to your email:
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <InputField
                    type="text"
                    maxLength={6}
                    value={verificationCode}
                    onChange={actionChangeVerificationCode}
                    placeholder="6-digit code"
                    className="font-mono tracking-widest text-center"
                    disabled={isDisabled}
                  />
                </div>
                <Button
                  type="button"
                  variant={ButtonVariant.PRIMARY}
                  size={ButtonSize.SM}
                  onClick={actionVerifyExistingEmail}
                  disabled={isDisabled || verificationCode.trim().length !== 6}
                  isLoading={isVerifyingCode}
                >
                  Confirm
                </Button>
              </div>
              {deliveryNotice && (
                <div className="mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2 text-[11px] text-amber-200/90 leading-relaxed">
                  {deliveryNotice}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Turn Off / On Alias Toggle */}
        <Toggle
          {...form.getField('useAlias')}
          label="Use Anonymous Alias"
          hint={
            useAlias !== false
              ? 'Active: New posts will display your unique nocturnal alias.'
              : 'Turned Off: New posts will display your unique display name.'
          }
          activeText="Alias ON"
          inactiveText="Alias OFF"
        />

        {/* Display Name Field */}
        <InputField
          {...form.getField('displayName')}
          type="text"
          label="Display Name (Unique)"
          labelVariant={LabelVariant.UPPERCASE}
          labelExtra={<span className="text-[10px] text-zinc-500">1 per user • Changeable</span>}
          leftElement={<UserIcon className="h-4 w-4 text-zinc-500" />}
          placeholder="e.g. Alex Rivera"
          hint="Must be unique across all users and not clash with anyone's alias. If you change this, your past and current posts made without an alias update automatically!"
        />

        {/* Anonymous Alias Field */}
        <div>
          <div className="flex gap-2 items-start">
            <div className="flex-1">
              <InputField
                {...form.getField('anonymousAlias')}
                type="text"
                label="Anonymous Alias (Unique)"
                labelVariant={LabelVariant.UPPERCASE}
                labelExtra={<span className="text-[10px] text-zinc-500">Unique to you • Changeable</span>}
                leftElement={<Sparkles className="h-4 w-4 text-zinc-500" />}
                placeholder="e.g. Neon Flâneur #18"
              />
            </div>
            <div className="pt-6">
              <Button
                type="button"
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.SM}
                disabled={isDisabled}
                onClick={actionRerollAlias}
                title="Generate a guaranteed conflict-free random nocturnal alias"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                className="border-violet-500/30 bg-violet-900/30 text-violet-200 hover:bg-violet-900/50 shrink-0 h-[38px]"
              >
                Reroll
              </Button>
            </div>
          </div>
          <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
            Must be unique across all users and cannot match anyone's display name.
          </p>
        </div>
      </div>
    </Form>
  );
}
