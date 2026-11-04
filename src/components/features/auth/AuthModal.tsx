import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useAuth } from '#shared/hooks';
import {
  AuthModalMode,
  AuthPromptReason,
  BaseModalProps,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
  SegmentedControlSize,
} from '#shared/types';
import { Modal, Button, SegmentedControl } from '#shared/ui';
import { AuthSpamWarningBanner } from './AuthSpamWarningBanner';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { UserProfileView } from './UserProfileView';

enum AuthFormId {
  ACCOUNT = 'auth-account-form',
  PROFILE_SETTINGS = 'profile-settings-form',
}

export type AuthModalProps = BaseModalProps<AuthPromptReason>;

export function AuthModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: AuthModalProps) {
  const { user } = useAuth();

  // Track sub-component busy and dirty states to disable modal close / save button
  const [isBusy, setIsBusy] = useState(false);
  const [isProfileDirty, setIsProfileDirty] = useState(false);

  // 'register' | 'login' | 'info'
  const [mode, setMode] = useState<AuthModalMode>(() => {
    if (user) {
      return AuthModalMode.INFO;
    }
    if (payload) {
      return AuthModalMode.REGISTER;
    }
    return AuthModalMode.LOGIN;
  });

  const isGuest = !user;

  // Transition to profile view if user successfully signs in while modal is open
  useEffect(() => {
    if (user) {
      setMode(AuthModalMode.INFO);
    }
    setIsBusy(false);
  }, [user]);

  const actionClose = () => {
    if (isBusy) {
      return;
    }
    onClose();
  };

  const actionBackToProfile = () => {
    setMode(AuthModalMode.INFO);
  };

  const actionChangeMode = (val: AuthModalMode) => {
    setMode(val);
  };

  const actionLoggedOut = () => {
    setMode(AuthModalMode.LOGIN);
  };

  const listenBusyChange = (busy: boolean) => {
    setIsBusy(busy);
  };

  const listenProfileDirtyChange = (dirty: boolean) => {
    setIsProfileDirty(dirty);
  };

  const isProfileMode = Boolean(user && mode === AuthModalMode.INFO);

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<ShieldCheck className="h-5 w-5" />}
      title={
        isGuest
          ? mode === AuthModalMode.REGISTER
            ? 'Create Account'
            : mode === AuthModalMode.LOGIN
            ? 'Sign In to Tonight'
            : 'Sign In or Register'
          : 'Account & Identity Settings'
      }
      subtitle={
        isGuest
          ? 'Register free to post evening plans, +1 activities, and customize your persona.'
          : 'Manage your unique display name, unique alias, and privacy preferences.'
      }
      footer={
        isProfileMode ? (
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              type="submit"
              form={AuthFormId.PROFILE_SETTINGS}
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy || !isProfileDirty}
              isLoading={isBusy}
              leftIcon={<Save className="h-3.5 w-3.5" />}
              className="shadow-md shadow-violet-600/30"
            >
              {isBusy ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 w-full">
            {user && (
              <Button
                variant={ButtonVariant.GHOST}
                size={ButtonSize.SM}
                type="button"
                onClick={actionBackToProfile}
                disabled={isBusy}
                className="text-zinc-400 hover:text-white"
              >
                Back to Profile
              </Button>
            )}

            <Button
              type="submit"
              form={AuthFormId.ACCOUNT}
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy}
              isLoading={isBusy}
              className="ml-auto shadow-md shadow-violet-600/30"
            >
              {isBusy
                ? 'Please wait...'
                : mode === AuthModalMode.LOGIN
                ? 'Sign In'
                : 'Verify & Create Account'}
            </Button>
          </div>
        )
      }
    >
      {/* Authenticated User Profile View */}
      {isProfileMode ? (
        <UserProfileView
          formId={AuthFormId.PROFILE_SETTINGS}
          onSavingChange={listenBusyChange}
          onDirtyChange={listenProfileDirtyChange}
          onLoggedOut={actionLoggedOut}
        />
      ) : (
        /* Guest / Unauthenticated Flow */
        <div className="space-y-3.5">
          {/* Action-Specific Anti-Spam Warning Banner */}
          {isGuest && payload && (
            <AuthSpamWarningBanner reason={payload} />
          )}

          {/* Mode Segmented Control */}
          {isGuest && (
            <SegmentedControl<AuthModalMode>
              value={mode}
              onChange={actionChangeMode}
              fullWidth
              size={SegmentedControlSize.SM}
              aria-label="Account authorization mode"
              options={[
                { value: AuthModalMode.REGISTER, label: 'Create Account' },
                { value: AuthModalMode.LOGIN, label: 'Sign In' },
              ]}
            />
          )}

          {/* Login or Register Form */}
          {mode === AuthModalMode.LOGIN ? (
            <LoginForm
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionClose}
              onSubmittingChange={listenBusyChange}
            />
          ) : (
            <RegisterForm
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionClose}
              onSubmittingChange={listenBusyChange}
            />
          )}
        </div>
      )}
    </Modal>
  );
};
