import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  Mail,
  Lock,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  Save,
  AlertTriangle,
  User as UserIcon,
  Eye,
  EyeOff,
  Check,
  X,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useModal } from '../../../context/ModalContext';
import { useActivities } from '../../../context/ActivitiesContext';
import {
  ModalType,
  AuthModalMode,
  AuthModalModeEnum,
  VerificationPurpose,
  VerificationPurposeEnum,
  AuthFormField,
  AuthFormFieldEnum,
  AuthPromptReasonEnum,
  ToastVariantEnum,
} from '../../../types';
import { evaluatePassword } from '../../../utils/passwordPolicy';
import {
  Modal,
  Button,
  InputField,
  Label,
  ToggleSwitch,
  SegmentedControl,
  Badge,
} from '../../ui';

export const AuthModal: React.FC = () => {
  const {
    user,
    loginWithEmail,
    registerWithEmail,
    sendVerificationCode,
    verifyEmailCode,
    updateProfile,
    logout,
    regenerateAlias,
  } = useAuth();
  const {
    activeModal,
    closeModal,
    triggerToast,
  } = useModal();
  const { refreshActivities } = useActivities();
  const isAuthModalOpen = activeModal?.type === ModalType.AUTH;
  const authPromptReason = activeModal?.type === ModalType.AUTH ? activeModal.payload : undefined;

  const isGuestOrUnauth = !user || user.isGuest;
  const [mode, setMode] = useState<AuthModalMode>(() =>
    user && !user.isGuest ? AuthModalModeEnum.INFO : AuthModalModeEnum.LOGIN
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string>();
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  // 60-second cooldown timer countdown
  useEffect(() => {
    if (resendCooldown <= 0) {return;}
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const [regDisplayName, setRegDisplayName] = useState('');
  const [regAlias, setRegAlias] = useState('');
  const [regUseAlias, setRegUseAlias] = useState(true);

  // Profile edit fields for authenticated user
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [aliasInput, setAliasInput] = useState('');
  const [useAliasToggle, setUseAliasToggle] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string>();

  // Field validation states (trigger on blur or submit, update in real-time)
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [touchedCode, setTouchedCode] = useState(false);
  const [touchedDisplayName, setTouchedDisplayName] = useState(false);
  const [touchedAlias, setTouchedAlias] = useState(false);
  const [serverFieldError, setServerFieldError] = useState<{
    field: AuthFormField;
    message: string;
  }>();

  const [submitting, setSubmitting] = useState(false);

  // Validation functions
  const getEmailError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormFieldEnum.EMAIL) {return serverFieldError.message;}
    const trimmed = email.trim();
    if (!trimmed) {return 'Please enter your email address.';}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Please enter a valid email address (e.g. name@example.com).';
    }
    return undefined;
  };

  const getPasswordError = (): string | undefined => {
    if (serverFieldError?.field === AuthFormFieldEnum.PASSWORD) {return serverFieldError.message;}
    if (!password) {return 'Please enter your password.';}
    if (mode === AuthModalModeEnum.REGISTER) {
      const evalRes = evaluatePassword(password);
      if (!evalRes.isValid) {
        return evalRes.errorMessage || 'Password does not meet security standards.';
      }
    }
    return undefined;
  };

  const getCodeError = (): string | undefined => {
    if (mode !== AuthModalModeEnum.REGISTER) {return undefined;}
    if (serverFieldError?.field === AuthFormFieldEnum.CODE) {return serverFieldError.message;}
    if (!codeSent) {return 'Please click "Send Verification Code" first.';}
    const trimmed = verificationCode.trim();
    if (!trimmed) {return 'Please enter the 6-digit verification code.';}
    if (trimmed.length !== 6) {return 'Verification code must be exactly 6 digits.';}
    return undefined;
  };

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

  const userDisplayName = user?.displayName;
  const userAlias = user?.anonymousAlias;
  const userUseAlias = user?.useAlias;
  const userId = user?.id;
  const userIsGuest = user?.isGuest;

  // Synchronize profile fields with current user
  useEffect(() => {
    if (userDisplayName !== undefined || userAlias !== undefined) {
      setDisplayNameInput(userDisplayName || '');
      setAliasInput(userAlias || '');
      setUseAliasToggle(userUseAlias !== false);
      setProfileSuccessMsg(undefined);
    }
  }, [userDisplayName, userAlias, userUseAlias]);

  // When opened via an action prompt (like attempting to post a plan or +1 as a guest), jump to register mode
  useEffect(() => {
    if (isAuthModalOpen) {
      setServerFieldError(undefined);
      setProfileSuccessMsg(undefined);
      setVerificationCode('');
      setCodeSent(false);
      setDeliveryNotice(undefined);
      setTouchedEmail(false);
      setTouchedPassword(false);
      setTouchedCode(false);
      setTouchedDisplayName(false);
      setTouchedAlias(false);
      if (!userId || userIsGuest) {
        if (authPromptReason === AuthPromptReasonEnum.CREATE || authPromptReason === AuthPromptReasonEnum.PLUS_ONE) {
          setMode(AuthModalModeEnum.REGISTER);
        } else {
          setMode(AuthModalModeEnum.LOGIN);
        }
      } else {
        setMode(AuthModalModeEnum.INFO);
      }
    }
  }, [isAuthModalOpen, authPromptReason, userId, userIsGuest]);

  const handleClose = React.useCallback(() => {
    setServerFieldError(undefined);
    setProfileSuccessMsg(undefined);
    setDeliveryNotice(undefined);
    setTouchedEmail(false);
    setTouchedPassword(false);
    setTouchedCode(false);
    setTouchedDisplayName(false);
    setTouchedAlias(false);
    closeModal();
  }, [closeModal]);

  if (!isAuthModalOpen) {return null;}

  const handleSendVerification = async (purpose: VerificationPurpose = VerificationPurposeEnum.REGISTER) => {
    const targetEmail = purpose === VerificationPurposeEnum.VERIFY ? (user?.email || email) : email;
    const cleanEmail = (targetEmail || '').trim();
    setTouchedEmail(true);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setServerFieldError({ field: AuthFormFieldEnum.EMAIL, message: 'Please enter a valid email address first.' });
      return;
    }

    setServerFieldError(undefined);
    setDeliveryNotice(undefined);
    setSendingCode(true);

    const res = await sendVerificationCode(cleanEmail, purpose);
    if (!res.success) {
      setServerFieldError({ field: AuthFormFieldEnum.EMAIL, message: res.error || 'Failed to send verification code' });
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
      triggerToast('Verification code sent! ✉️', `Check ${cleanEmail} for your 6-digit code`, ToastVariantEnum.INFO);
    }
    setSendingCode(false);
  };

  const handleVerifyExistingEmail = async () => {
    setTouchedCode(true);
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

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerFieldError(undefined);
    setTouchedEmail(true);
    setTouchedPassword(true);
    if (mode === AuthModalModeEnum.REGISTER) {
      setTouchedCode(true);
    }

    const emailErr = getEmailError();
    const passErr = getPasswordError();
    const codeErr = getCodeError();

    if (emailErr || passErr || codeErr) {
      return;
    }

    setSubmitting(true);
    const res = mode === AuthModalModeEnum.LOGIN
      ? await loginWithEmail(email.trim(), password.trim())
      : await registerWithEmail(
          email.trim(),
          password.trim(),
          verificationCode.trim(),
          regDisplayName.trim() || undefined,
          regAlias.trim() || undefined,
          regUseAlias
        );

    if (!res.success) {
      const targetField: AuthFormField = res.field || AuthFormFieldEnum.GENERAL;
      setServerFieldError({ field: targetField, message: res.error || 'Authentication failed' });
      triggerToast('Authentication failed', res.error || 'Please check your inputs and try again.', ToastVariantEnum.ERROR);
      if (targetField === AuthFormFieldEnum.EMAIL) {setTouchedEmail(true);}
      else if (targetField === AuthFormFieldEnum.PASSWORD) {setTouchedPassword(true);}
      else if (targetField === AuthFormFieldEnum.CODE) {setTouchedCode(true);}
      else if (targetField === AuthFormFieldEnum.ALIAS) {setTouchedAlias(true);}
      setSubmitting(false);
      return;
    }

    triggerToast(
      mode === AuthModalModeEnum.LOGIN ? 'Signed in successfully! 🌙' : 'Account registered & verified! 🌙',
      mode === AuthModalModeEnum.LOGIN ? 'Welcome back to Tonight.' : 'Welcome! Your email has been verified.',
      ToastVariantEnum.SUCCESS
    );
    setMode(AuthModalModeEnum.INFO);
    handleClose();
    await refreshActivities();
    setSubmitting(false);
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

  return (
    <Modal
      isOpen={isAuthModalOpen}
      onClose={handleClose}
      maxWidth="lg"
      showScrollHint={true}
      icon={<ShieldCheck className="h-5 w-5" />}
      title={
        isGuestOrUnauth
          ? mode === AuthModalModeEnum.REGISTER
            ? 'Create Account'
            : mode === AuthModalModeEnum.LOGIN
            ? 'Sign In to Tonight'
            : 'Sign In or Register'
          : 'Account & Identity Settings'
      }
      subtitle={
        isGuestOrUnauth
          ? 'Register free to post evening plans, +1 activities, and customize your persona.'
          : 'Manage your unique display name, unique alias, and privacy preferences.'
      }
      footer={
        user && !user.isGuest && mode === AuthModalModeEnum.INFO ? (
          <div className="flex items-center justify-between gap-2 w-full">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={handleClose}
              className="text-zinc-400 hover:text-white"
            >
              Done
            </Button>
            <Button
              type="submit"
              form="profile-settings-form"
              variant="primary"
              size="sm"
              disabled={isSavingProfile}
              isLoading={isSavingProfile}
              leftIcon={<Save className="h-3.5 w-3.5" />}
              className="shadow-md shadow-violet-600/30"
            >
              {isSavingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 w-full">
            {user && !user.isGuest ? (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setMode(AuthModalModeEnum.INFO)}
                className="text-zinc-400 hover:text-white"
              >
                Back to Profile
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={handleClose}
                className="text-zinc-400 hover:text-white"
              >
                Cancel
              </Button>
            )}

            <Button
              type="submit"
              form="auth-account-form"
              variant="primary"
              size="sm"
              disabled={submitting}
              isLoading={submitting}
              className="ml-auto shadow-md shadow-violet-600/30"
            >
              {submitting ? 'Please wait...' : mode === AuthModalModeEnum.LOGIN ? 'Sign In' : 'Verify & Create Account'}
            </Button>
          </div>
        )
      }
    >
      {profileSuccessMsg && (
        <div className="mb-3 shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          <span>{profileSuccessMsg}</span>
        </div>
      )}

      {/* Authenticated User Profile Settings */}
      {user && !user.isGuest && mode === 'info' ? (
        <form id="profile-settings-form" onSubmit={handleSaveProfile} noValidate className="space-y-4">
          {/* Identity Status Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl text-white font-bold text-sm shadow-md ring-2 ring-zinc-700/50 ${
                    user?.avatarColor || 'bg-violet-600'
                  }`}
                >
                  {(useAliasToggle ? user?.anonymousAlias : (user?.displayName || user?.email?.split('@')[0]))?.charAt(0) || 'U'}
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
                    {useAliasToggle ? user?.anonymousAlias : (user?.displayName || user?.email?.split('@')[0])}
                  </h3>
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => {
                  logout();
                  setMode('login');
                  triggerToast('Logged out', 'Switched to guest session.', 'info');
                }}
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
                    onClick={() => handleSendVerification('verify')}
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
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-xs">
            <div className="flex items-center justify-between mb-2">
              <Label as="span" variant="secondary" size="xs">Switch Test User (New York)</Label>
              <span className="text-[10px] text-zinc-400 font-mono">pw: password1</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((num) => {
                const testEmail = `test-user-${num}@example.com`;
                const isCurrent = user?.email?.toLowerCase() === testEmail;
                return (
                  <Button
                    key={num}
                    type="button"
                    variant={isCurrent ? 'primary' : 'secondary'}
                    size="xs"
                    onClick={async () => {
                      setSubmitting(true);
                      setServerFieldError(undefined);
                      const res = await loginWithEmail(testEmail, 'password1');
                      if (res.success) {
                        triggerToast(`Switched to test-user-${num}! 🌙`, 'From New York');
                        await refreshActivities();
                      } else {
                        setServerFieldError({ field: res.field || 'general', message: res.error || 'Login failed' });
                      }
                      setSubmitting(false);
                    }}
                    className={`!flex-col !h-auto !py-1.5 !px-1 ${
                      isCurrent
                        ? '!border-violet-500 !bg-violet-600/30 text-white font-bold'
                        : '!border-zinc-800 !bg-zinc-900/80 text-zinc-300 hover:!border-violet-500/60'
                    }`}
                  >
                    <span className="text-[11px] font-bold">User {num}</span>
                    <span className="text-[9px] text-zinc-400 font-normal">
                      {num === 3 ? 'Name' : 'Alias'}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </form>
        ) : (
          /* Login & Registration Forms */
          <form id="auth-account-form" onSubmit={handleAuthSubmit} noValidate className="space-y-3.5">
            {/* Action-Specific Anti-Spam / Anti-Advertising Warning Banner */}
              {isGuestOrUnauth && authPromptReason && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-amber-100 block">
                        {authPromptReason === 'create'
                          ? 'Registration Required to Post Plans'
                          : 'Registration Required to +1 Activities'}
                      </span>
                      <p className="mt-1 text-[11px] text-amber-200/80 leading-relaxed">
                        {authPromptReason === 'create'
                          ? 'To protect Tonight from commercial advertising and spam, creating new plans is reserved for verified registered accounts.'
                          : 'To keep trends genuine, only registered members can +1 activities into their nightly itinerary.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Mode Toggle when guest or unauthenticated */}
              {isGuestOrUnauth && (
                <SegmentedControl<AuthModalMode>
                  value={mode}
                  onChange={(val) => {
                    setMode(val);
                    setServerFieldError(undefined);
                  }}
                  fullWidth
                  size="sm"
                  options={[
                    { value: AuthModalModeEnum.REGISTER, label: 'Create Account (Free)' },
                    { value: AuthModalModeEnum.LOGIN, label: 'Sign In' },
                  ]}
                />
              )}
            {/* Quick Test Users Autofill Pills */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <Label as="span" variant="secondary" size="2xs">Quick Test Users (New York)</Label>
                <span className="text-[10px] text-zinc-400 font-mono">pw: password1</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <Button
                    key={num}
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      setEmail(`test-user-${num}@example.com`);
                      setPassword('password1');
                      setMode('login');
                      setServerFieldError(undefined);
                      setTouchedEmail(false);
                      setTouchedPassword(false);
                    }}
                    className="!py-1 !text-[11px] !border-zinc-700 !bg-zinc-800/90 text-zinc-200 hover:!border-violet-500 hover:!bg-violet-950/40 hover:text-white justify-center"
                  >
                    User {num}
                  </Button>
                ))}
              </div>
            </div>

            {/* Email Field */}
            <div>
              <InputField
                id="auth-email-input"
                type="email"
                label="Email"
                labelVariant="uppercase-muted"
                labelExtra={
                  mode === 'register' ? (
                    <span className="text-[10px] text-violet-400 font-medium">Must be verified</span>
                  ) : undefined
                }
                icon={<Mail className="h-4 w-4 text-zinc-500" />}
                value={email}
                onBlur={() => setTouchedEmail(true)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setServerFieldError(undefined);
                }}
                placeholder="e.g. your@email.com"
                error={getEmailError()}
                touched={touchedEmail}
              />
              {mode === 'register' && (
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">
                    {codeSent ? 'Verification code sent to email.' : 'Step 1: Get 6-digit verification code'}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => handleSendVerification('register')}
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
              )}
            </div>

            {/* Verification Code Field (Register Mode) */}
            {mode === 'register' && (
              <div>
                <InputField
                  id="auth-verification-code-input"
                  type="text"
                  label="Verification Code (6 Digits)"
                  labelVariant="uppercase-muted"
                  icon={<ShieldCheck className="h-4 w-4 text-zinc-500" />}
                  maxLength={6}
                  value={verificationCode}
                  onBlur={() => setTouchedCode(true)}
                  onChange={(e) => {
                    setVerificationCode(e.target.value.replace(/\D/g, ''));
                    setServerFieldError(undefined);
                  }}
                  placeholder="Enter 6-digit code"
                  className="font-mono tracking-widest text-center"
                  error={getCodeError()}
                  touched={touchedCode}
                />
                {deliveryNotice && (
                  <div className="mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-[11px] text-amber-200/90 leading-relaxed">
                    <p className="font-semibold text-amber-200 mb-0.5">Email Delivery Note</p>
                    <p>{deliveryNotice}</p>
                  </div>
                )}
              </div>
            )}

            <div>
              {(() => {
                const passwordEval = evaluatePassword(password);
                return (
                  <>
                    <InputField
                      id="auth-password-input"
                      type={showPassword ? 'text' : 'password'}
                      label="Password"
                      labelVariant="uppercase-muted"
                      icon={<Lock className="h-4 w-4 text-zinc-500" />}
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex={-1}
                          className="text-zinc-500 hover:text-zinc-300 p-1 focus:outline-none transition-colors"
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      }
                      value={password}
                      onBlur={() => setTouchedPassword(true)}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setServerFieldError(undefined);
                      }}
                      placeholder=""
                      error={getPasswordError()}
                      touched={touchedPassword}
                    />

                    {/* Registration Password Strength & Rule Checklist */}
                    {mode === 'register' && password.length > 0 && (
                      <div className="mt-2.5 space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-xs">
                        {/* Strength Indicator Header */}
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-400 font-medium">Password Strength:</span>
                          <span
                            className={`font-semibold ${
                              passwordEval.score <= 1
                                ? 'text-rose-400'
                                : passwordEval.score === 2
                                ? 'text-amber-400'
                                : passwordEval.score === 3
                                ? 'text-emerald-400'
                                : 'text-violet-400'
                            }`}
                          >
                            {passwordEval.strengthLabel}
                          </span>
                        </div>

                        {/* Strength Bar */}
                        <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                          {[1, 2, 3, 4].map((step) => {
                            const active = passwordEval.score >= step;
                            let colorClass = 'bg-zinc-800';
                            if (active) {
                              if (passwordEval.score <= 1) {colorClass = 'bg-rose-500';}
                              else if (passwordEval.score === 2) {colorClass = 'bg-amber-500';}
                              else if (passwordEval.score === 3) {colorClass = 'bg-emerald-500';}
                              else {colorClass = 'bg-violet-500';}
                            }
                            return (
                              <div
                                key={step}
                                className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
                              />
                            );
                          })}
                        </div>

                        {/* Rules Checklist */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                          {passwordEval.rules.map((rule) => (
                            <div
                              key={rule.id}
                              className={`flex items-center gap-1.5 transition-colors ${
                                rule.met ? 'text-emerald-400 font-medium' : 'text-zinc-500'
                              }`}
                            >
                              {rule.met ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <X className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                              )}
                              <span>{rule.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>


            {/* Registration Extra Fields (Display Name, Alias, Alias Toggle) */}
            {mode === AuthModalModeEnum.REGISTER && (
              <>
                <InputField
                  id="reg-displayname-input"
                  type="text"
                  label="Display Name (Unique)"
                  labelVariant="uppercase-muted"
                  labelOptional="Optional"
                  icon={<UserIcon className="h-4 w-4 text-zinc-500" />}
                  value={regDisplayName}
                  onBlur={() => setTouchedDisplayName(true)}
                  onChange={(e) => {
                    setRegDisplayName(e.target.value);
                    setServerFieldError(undefined);
                  }}
                  placeholder="e.g. Alex Rivera (must be unique)"
                  maxLength={30}
                  error={getDisplayNameError()}
                  touched={touchedDisplayName}
                />

                <InputField
                  id="reg-alias-input"
                  type="text"
                  label="Anonymous Alias (Unique)"
                  labelVariant="uppercase-muted"
                  labelOptional="Optional"
                  icon={<Sparkles className="h-4 w-4 text-zinc-500" />}
                  value={regAlias}
                  onBlur={() => setTouchedAlias(true)}
                  onChange={(e) => {
                    setRegAlias(e.target.value);
                    setServerFieldError(undefined);
                  }}
                  placeholder="Leave empty for unique random persona"
                  maxLength={30}
                  error={getAliasError()}
                  touched={touchedAlias}
                />

                <ToggleSwitch
                  checked={regUseAlias}
                  onChange={setRegUseAlias}
                  label="Start with Alias Active"
                  description={
                    regUseAlias ? 'Posts will be anonymous' : 'Posts will use your display name'
                  }
                  activeText="Alias ON"
                  inactiveText="Alias OFF"
                />
              </>
            )}

            {/* General form error if not field-specific */}
            {serverFieldError?.field === AuthFormFieldEnum.GENERAL && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-300 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{serverFieldError.message}</span>
              </div>
            )}
          </form>
        )}
    </Modal>
  );
};
