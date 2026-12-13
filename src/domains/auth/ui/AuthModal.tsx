import React, { useState } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useAuth } from '../store/useAuth';
import {
  AuthModalMode,
  AuthModalPayload,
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
import { ResetPasswordForm } from './ResetPasswordForm';
import { UserProfileView } from './UserProfileView';

enum AuthFormId {
  ACCOUNT = 'auth-account-form',
  PROFILE_SETTINGS = 'profile-settings-form',
}

export type AuthModalProps = BaseModalProps<AuthModalPayload>;

export function AuthModal({ isOpen, isPrompt, onClose, onResolve, payload, onExitComplete }: AuthModalProps) {
  const user = useAuth((s) => s.user);
  const reason = payload?.reason;
  const isAuthGate = Boolean(isPrompt);

  // Track sub-component busy and profile dirty states
  const [isFormBusy, setIsFormBusy] = useState(false);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [loginSubmitLabel, setLoginSubmitLabel] = useState('Sign In');
  const [carryEmail, setCarryEmail] = useState('');
  const isBusy = isFormBusy;

  // Guests and auth prompts always land on Sign In; authenticated members open Account & Identity Settings.
  const [mode, setMode] = useState<AuthModalMode>(() =>
    user && !isAuthGate ? AuthModalMode.INFO : AuthModalMode.LOGIN,
  );

  const actionClose = () => {
    if (isBusy) {
      return;
    }
    onClose();
  };

  const actionAuthSuccess = () => {
    if (isAuthGate && onResolve) {
      onResolve(true);
      return;
    }
    onClose();
  };

  const actionChangeMode = (val: AuthModalMode) => {
    if (isBusy) {
      return;
    }
    setIsFormBusy(false);
    setMode(val);
  };

  const actionLoggedOut = () => {
    setIsFormBusy(false);
    setMode(AuthModalMode.LOGIN);
  };

  const listenBusyChange = (busy: boolean) => {
    setIsFormBusy(busy);
  };

  const listenProfileDirtyChange = (dirty: boolean) => {
    setIsProfileDirty(dirty);
  };

  const listenLoginSubmitLabelChange = (label: string) => {
    setLoginSubmitLabel(label);
  };

  const actionOpenResetPassword = (email: string) => {
    if (isBusy) {
      return;
    }
    setCarryEmail(email);
    setIsFormBusy(false);
    setMode(AuthModalMode.RESET_PASSWORD);
  };

  const actionBackToLogin = (email: string) => {
    if (isBusy) {
      return;
    }
    setCarryEmail(email);
    setIsFormBusy(false);
    setMode(AuthModalMode.LOGIN);
  };

  const isProfileMode = Boolean(user && !isAuthGate && mode === AuthModalMode.INFO);
  const isResetPasswordMode = mode === AuthModalMode.RESET_PASSWORD;

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Icon icon={ShieldCheck} size={IconSize.LG} />}
      title={
        isProfileMode
          ? 'Account & Identity Settings'
          : isResetPasswordMode
            ? 'Reset Password'
            : mode === AuthModalMode.REGISTER
              ? 'Create Account'
              : 'Sign In to Tonight'
      }
      subtitle={
        isProfileMode
          ? 'Manage your unique display name, unique alias, and privacy preferences.'
          : isResetPasswordMode
            ? 'Enter your email for a 6-digit code to choose a new password.'
            : 'Sign in or register free to post evening plans, +1 activities, and customize your persona.'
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
          <Row justify={LayoutJustify.END} sm fullWidth>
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
                : isResetPasswordMode
                  ? 'Reset Password & Sign In'
                  : mode === AuthModalMode.LOGIN
                    ? loginSubmitLabel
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
        /* Guest / Auth-Gate Flow */
        <Stack md>
          {/* Action-Specific Anti-Spam Warning Banner */}
          {reason && <AuthSpamWarningBanner reason={reason} />}

          {/* Mode Segmented Control */}
          {!isResetPasswordMode && (
            <SegmentedControl<AuthModalMode>
              value={mode}
              onChange={actionChangeMode}
              disabled={isBusy}
              fullWidth
              size={SegmentedControlSize.SM}
              aria-label="Account authorization mode"
              options={[
                { value: AuthModalMode.LOGIN, label: 'Sign In' },
                { value: AuthModalMode.REGISTER, label: 'Create Account' },
              ]}
            />
          )}

          {/* Login, Reset Password, or Register Form */}
          {isResetPasswordMode ? (
            <ResetPasswordForm
              initialEmail={carryEmail}
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionAuthSuccess}
              onBackToLogin={actionBackToLogin}
              onSubmittingChange={listenBusyChange}
              suppressSuccessToast={isAuthGate}
            />
          ) : mode === AuthModalMode.LOGIN ? (
            <LoginForm
              initialEmail={carryEmail}
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionAuthSuccess}
              onForgotPassword={actionOpenResetPassword}
              onSubmittingChange={listenBusyChange}
              onSubmitLabelChange={listenLoginSubmitLabelChange}
              suppressSuccessToast={isAuthGate}
            />
          ) : (
            <RegisterForm
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionAuthSuccess}
              onSubmittingChange={listenBusyChange}
              suppressSuccessToast={isAuthGate}
            />
          )}
        </Stack>
      )}
    </Modal>
  );
}
