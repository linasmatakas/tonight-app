import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useAuth } from '../store/useAuth';
import {
  AuthModalMode,
  AuthPromptReason,
  BaseModalProps,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
  SegmentedControlSize,
  IconSize,
  LayoutJustify,
} from '#shared/types';
import { Modal, Button, Icon, SegmentedControl, Stack, Row } from '#shared/ui';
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
  const user = useAuth((s) => s.user);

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
      icon={<Icon icon={ShieldCheck} size={IconSize.LG} />}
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
          <Row justify={LayoutJustify.END} sm fullWidth>
            <Button
              type="submit"
              form={AuthFormId.PROFILE_SETTINGS}
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy || !isProfileDirty}
              isLoading={isBusy}
              leftIcon={<Icon icon={Save} size={IconSize.SM} />}
            >
              {isBusy ? 'Saving...' : 'Save Changes'}
            </Button>
          </Row>
        ) : (
          <Row justify={user ? LayoutJustify.BETWEEN : LayoutJustify.END} sm fullWidth>
            {user && (
              <Button
                variant={ButtonVariant.GHOST}
                size={ButtonSize.SM}
                type="button"
                onClick={actionBackToProfile}
                disabled={isBusy}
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
            >
              {isBusy
                ? 'Please wait...'
                : mode === AuthModalMode.LOGIN
                ? 'Sign In'
                : 'Verify & Create Account'}
            </Button>
          </Row>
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
        <Stack md>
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
        </Stack>
      )}
    </Modal>
  );
};
