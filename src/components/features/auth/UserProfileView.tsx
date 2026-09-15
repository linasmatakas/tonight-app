import React, { useState, useEffect } from 'react';
import {
  LogOut,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  User as UserIcon,
  RefreshCw,
} from 'lucide-react';
import { useAuth, useModal, useActivities } from '../../../hooks';
import {
  AuthFormField,
  AuthFormFieldEnum,
  VerificationPurposeEnum,
  ToastVariantEnum,
} from '../../../types';
import { Button, InputField, Label, ToggleSwitch, Badge } from '../../ui';
import { QuickTestUsersSwitcher } from './QuickTestUsersSwitcher';

export interface UserProfileViewProps {
  onLoggedOut: () => void;
  formId?: string;
  onSavingChange?: (saving: boolean) => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  onLoggedOut,
  formId = 'profile-settings-form',
  onSavingChange,
}) => {
  const {
    user,
    sendVerificationCode,
    verifyEmailCode,
    updateProfile,
    logout,
    regenerateAlias,
    loginWithEmail,
  } = useAuth();
  const { triggerToast } = useModal();
  const { refreshActivities } = useActivities();

  // Profile edit fields
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [aliasInput, setAliasInput] = useState('');
  const [useAliasToggle, setUseAliasToggle] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string>();

  // Verification state for unverified accounts
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string>();
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  // Field validation states
  const [touchedDisplayName, setTouchedDisplayName] = useState(false);
  const [touchedAlias, setTouchedAlias] = useState(false);
  const [serverFieldError, setServerFieldError] = useState<{
    field: AuthFormField;
    message: string;
  }>();

  // 60-second cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) {return;}
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const userDisplayName = user?.displayName;
  const userAlias = user?.anonymousAlias;
  const userUseAlias = user?.useAlias;

  // Synchronize profile fields with current user
  useEffect(() => {
    if (userDisplayName !== undefined || userAlias !== undefined) {
      setDisplayNameInput(userDisplayName || '');
      setAliasInput(userAlias || '');
      setUseAliasToggle(userUseAlias !== false);
      setProfileSuccessMsg(undefined);
    }
  }, [userDisplayName, userAlias, userUseAlias]);

  const getDisplayNameError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormFieldEnum.DISPLAY_NAME) {return serverFieldError.message;}
    if (displayNameInput.trim().length > 30) {return 'Display name must be 30 characters or less.';}
    return undefined;
  };

  const getAliasError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormFieldEnum.ALIAS) {return serverFieldError.message;}
    if (aliasInput.trim().length > 30) {return 'Alias must be 30 characters or less.';}
    return undefined;
  };

  const handleSendVerification = async () => {
    if (!user?.email) {return;}
    setSendingCode(true);
    setServerFieldError(undefined);
    setDeliveryNotice(undefined);

    const res = await sendVerificationCode(user.email, VerificationPurposeEnum.VERIFY);
    if (!res.success) {
      triggerToast('Could not send code', res.error || 'Failed to deliver verification code.', ToastVariantEnum.ERROR);
      if (res.retryAfter) {
        setResendCooldown(res.retryAfter);
      }
    } else {
      setCodeSent(true);
      setResendCooldown(60);
      if (res.deliveryWarning) {
        setDeliveryNotice(res.deliveryWarning);
      }
      triggerToast('Verification code sent! ✉️', `Check ${user.email} for your 6-digit code`, ToastVariantEnum.INFO);
    }
    setSendingCode(false);
  };

  const handleVerifyExistingEmail = async () => {
    if (!user?.email || !verificationCode.trim()) {
      setServerFieldError({ field: AuthFormFieldEnum.CODE, message: 'Please enter your 6-digit verification code.' });
      return;
    }
    setIsVerifyingCode(true);
    setServerFieldError(undefined);

    const res = await verifyEmailCode(user.email, verificationCode.trim());
    if (!res.success) {
      setServerFieldError({ field: AuthFormFieldEnum.CODE, message: res.error || 'Verification code failed' });
      triggerToast('Verification failed', res.error || 'Invalid or expired code', ToastVariantEnum.ERROR);
    } else {
      triggerToast('Email verified! ✅', 'Your account is now verified.', ToastVariantEnum.SUCCESS);
      setVerificationCode('');
      setCodeSent(false);
      setDeliveryNotice(undefined);
    }
    setIsVerifyingCode(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerFieldError(undefined);
    setProfileSuccessMsg(undefined);
    setTouchedDisplayName(true);
    setTouchedAlias(true);

    const nameErr = getDisplayNameError();
    const aliasErr = getAliasError();
    if (nameErr || aliasErr) {
      return;
    }

    setIsSavingProfile(true);
    onSavingChange?.(true);

    const res = await updateProfile({
      displayName: displayNameInput.trim() || undefined,
      anonymousAlias: aliasInput.trim() || undefined,
      useAlias: useAliasToggle,
    });

    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormFieldEnum.GENERAL;
      setServerFieldError({ field: targetField, message: res.error || 'Failed to update profile.' });
      triggerToast('Could not save profile', res.error || 'Failed to update profile.', ToastVariantEnum.ERROR);
    } else {
      setProfileSuccessMsg('Profile updated! Names and historic posts synchronized.');
      triggerToast('Profile saved! ✨', 'Updated identity and refreshed activities.', ToastVariantEnum.SUCCESS);
      await refreshActivities();
    }
    setIsSavingProfile(false);
    onSavingChange?.(false);
  };

  const handleRerollAlias = async () => {
    setServerFieldError(undefined);
    const newAlias = await regenerateAlias();
    if (newAlias) {
      setAliasInput(newAlias);
      triggerToast('Generated new unique alias! ✨', newAlias, ToastVariantEnum.SUCCESS);
      await refreshActivities();
    } else {
      triggerToast('Could not roll alias', 'Failed to generate a new alias. Please try again.', ToastVariantEnum.ERROR);
    }
  };

  const handleTestUserSwitch = async (num: number, testEmail: string) => {
    setServerFieldError(undefined);
    const res = await loginWithEmail(testEmail, 'password1');
    if (res.success) {
      triggerToast(`Switched to test-user-${num}! 🌙`, 'From New York');
      await refreshActivities();
    } else {
      setServerFieldError({ field: res.field || AuthFormFieldEnum.GENERAL, message: res.error || 'Login failed' });
    }
  };

  const handleLogout = () => {
    logout();
    onLoggedOut();
    triggerToast('Logged out', 'Switched to guest session.', ToastVariantEnum.INFO);
  };

  const currentPostingName = useAliasToggle
    ? user?.anonymousAlias
    : (user?.displayName || user?.email?.split('@')[0]);

  return (
    <form id={formId} onSubmit={handleSaveProfile} noValidate className="space-y-4">
      {profileSuccessMsg && (
        <div className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          <span>{profileSuccessMsg}</span>
        </div>
      )}

      {/* Identity Status Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-white font-bold text-sm shadow-md ring-2 ring-zinc-700/50 ${
                user?.avatarColor || 'bg-violet-600'
              }`}
            >
              {currentPostingName?.charAt(0) || 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Label as="span" variant="muted" size="xs">Posting As:</Label>
                <Badge
                  variant={useAliasToggle ? 'indigo' : 'emerald'}
                  size="xs"
                >
                  {useAliasToggle ? 'Anonymous Alias Active' : 'Display Name Active'}
                </Badge>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                {currentPostingName}
              </h3>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={handleLogout}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            className="!border-zinc-800 !bg-zinc-900 !text-rose-400 hover:!bg-rose-500/10 hover:!text-rose-300 transition"
            title="Switch to guest or another account"
          >
            <span className="hidden sm:inline">Log Out</span>
          </Button>
        </div>
      </div>

      {/* Profile Editing Form Fields */}
      <div className="space-y-3.5">
        {/* Account Email & Verification Status */}
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Label as="span" variant="secondary" size="xs">Account Email</Label>
                {user?.isEmailVerified ? (
                  <Badge variant="emerald" size="xs" leftIcon={<CheckCircle2 className="h-3 w-3" />}>
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="amber" size="xs" leftIcon={<AlertTriangle className="h-3 w-3" />}>
                    Unverified
                  </Badge>
                )}
              </div>
              <p className="text-xs text-zinc-300 mt-1 font-mono">{user?.email}</p>
            </div>
            {!user?.isEmailVerified && (
              <Button
                type="button"
                variant="amber"
                size="xs"
                onClick={handleSendVerification}
                disabled={sendingCode || resendCooldown > 0}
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
              <Label as="span" variant="default" size="xs" className="block mb-1.5 font-medium">
                Enter the 6-digit code sent to your email:
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <InputField
                    id="verify-account-code-input"
                    type="text"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit code"
                    className="font-mono tracking-widest text-center"
                  />
                </div>
                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  onClick={handleVerifyExistingEmail}
                  disabled={isVerifyingCode || verificationCode.trim().length !== 6}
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
        <ToggleSwitch
          id="toggle-alias-active-btn"
          checked={useAliasToggle}
          onChange={setUseAliasToggle}
          disabled={isSavingProfile}
          label="Use Anonymous Alias"
          description={
            useAliasToggle
              ? 'Active: New posts will display your unique nocturnal alias.'
              : 'Turned Off: New posts will display your unique display name.'
          }
          activeText="Alias ON"
          inactiveText="Alias OFF"
        />

        {/* Display Name Field */}
        <InputField
          id="profile-displayname-input"
          type="text"
          label="Display Name (Unique)"
          labelVariant="uppercase"
          labelExtra={<span className="text-[10px] text-zinc-500">1 per user • Changeable</span>}
          icon={<UserIcon className="h-4 w-4 text-zinc-500" />}
          value={displayNameInput}
          disabled={isSavingProfile}
          onBlur={() => setTouchedDisplayName(true)}
          onChange={(e) => {
            setDisplayNameInput(e.target.value);
            setServerFieldError(undefined);
          }}
          placeholder="e.g. Alex Rivera"
          maxLength={30}
          error={getDisplayNameError()}
          touched={touchedDisplayName}
          hint="Must be unique across all users and not clash with anyone's alias. If you change this, your past and current posts made without an alias update automatically!"
        />

        {/* Anonymous Alias Field */}
        <div>
          <div className="flex gap-2 items-start">
            <div className="flex-1">
              <InputField
                id="profile-alias-input"
                type="text"
                label="Anonymous Alias (Unique)"
                labelVariant="uppercase"
                labelExtra={<span className="text-[10px] text-zinc-500">Unique to you • Changeable</span>}
                icon={<Sparkles className="h-4 w-4 text-zinc-500" />}
                value={aliasInput}
                disabled={isSavingProfile}
                onBlur={() => setTouchedAlias(true)}
                onChange={(e) => {
                  setAliasInput(e.target.value);
                  setServerFieldError(undefined);
                }}
                placeholder="e.g. Neon Flâneur #18"
                maxLength={30}
                error={getAliasError()}
                touched={touchedAlias}
              />
            </div>
            <div className="pt-6">
              <Button
                id="profile-reroll-alias-btn"
                type="button"
                variant="secondary"
                size="sm"
                disabled={isSavingProfile}
                onClick={handleRerollAlias}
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

      {/* Quick Test Users Switcher */}
      <QuickTestUsersSwitcher
        variant="grid"
        currentEmail={user?.email}
        onSelectUser={handleTestUserSwitch}
      />
    </form>
  );
};
