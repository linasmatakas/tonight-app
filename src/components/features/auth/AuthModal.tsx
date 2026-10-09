import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useAuth } from '../../../hooks';
import {
  AuthModalMode,
  AuthPromptReason,
  BaseModalProps,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
  SegmentedControlSize,
} from '../../../types';
import { Modal, Button, SegmentedControl } from '../../ui';
import { AuthSpamWarningBanner } from './AuthSpamWarningBanner';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { UserProfileView } from './UserProfileView';

export type AuthModalProps = BaseModalProps<AuthPromptReason>;

export function AuthModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: AuthModalProps) {
  const { user } = useAuth();

  // Track sub-component busy states to disable modal close / show loading
  const [isBusy, setIsBusy] = useState(false);

  // 'register' | 'login' | 'info'
  const [mode, setMode] = useState<AuthModalMode>(() =>
    user && !user.isGuest ? AuthModalMode.INFO : AuthModalMode.REGISTER
  );

  const isGuestOrUnauth = !user || user.isGuest;

  // Whenever modal opens or user auth status changes, pick the logical default mode
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (user && !user.isGuest) {
      setMode(AuthModalMode.INFO);
    } else if (payload) {
      setMode(AuthModalMode.REGISTER);
    } else {
      setMode(AuthModalMode.LOGIN);
    }
    setIsBusy(false);
  }, [isOpen, user, payload]);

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

  const isProfileMode = Boolean(user && !user.isGuest && mode === AuthModalMode.INFO);

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<ShieldCheck className="h-5 w-5" />}
      title={
        isGuestOrUnauth
          ? mode === AuthModalMode.REGISTER
            ? 'Create Account'
            : mode === AuthModalMode.LOGIN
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
        isProfileMode ? (
          <div className="flex items-center justify-between gap-2 w-full">
            <Button
              variant={ButtonVariant.GHOST}
              size={ButtonSize.SM}
              type="button"
              onClick={actionClose}
              disabled={isBusy}
              className="text-zinc-400 hover:text-white"
            >
              Done
            </Button>
            <Button
              type="submit"
              form="profile-settings-form"
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy}
              isLoading={isBusy}
              leftIcon={<Save className="h-3.5 w-3.5" />}
              className="shadow-md shadow-violet-600/30"
            >
              {isBusy ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 w-full">
            {user && !user.isGuest ? (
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
            ) : (
              <Button
                variant={ButtonVariant.GHOST}
                size={ButtonSize.SM}
                type="button"
                onClick={actionClose}
                disabled={isBusy}
                className="text-zinc-400 hover:text-white"
              >
                Cancel
              </Button>
            )}

            <Button
              type="submit"
              form="auth-account-form"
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
          formId="profile-settings-form"
          onSavingChange={listenBusyChange}
          onLoggedOut={actionLoggedOut}
        />
      ) : (
        /* Guest / Unauthenticated Flow */
        <div className="space-y-3.5">
          {/* Action-Specific Anti-Spam Warning Banner */}
          {isGuestOrUnauth && payload && (
            <AuthSpamWarningBanner reason={payload} />
          )}

          {/* Mode Segmented Control */}
          {isGuestOrUnauth && (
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
              formId="auth-account-form"
              onSuccess={actionClose}
              onSubmittingChange={listenBusyChange}
            />
          ) : (
            <RegisterForm
              formId="auth-account-form"
              onSuccess={actionClose}
              onSubmittingChange={listenBusyChange}
            />
          )}
        </div>
      )}
    </Modal>
  );
};
