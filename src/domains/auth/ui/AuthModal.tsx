import React, { useState } from 'react';
import { ShieldCheck, Trash2, LogOut } from 'lucide-react';
import { useToast } from '#shared/store/ui';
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
  ToastVariant,
} from '#shared/types';
import { Modal, Button, Icon, SegmentedControl, Stack, Row } from '#shared/ui';
import { AuthSpamWarningBanner } from './AuthSpamWarningBanner';
import { DeleteAccountForm } from './DeleteAccountForm';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { ResetPasswordForm } from './ResetPasswordForm';
import { UserProfileView } from './UserProfileView';

enum AuthFormId {
  ACCOUNT = 'auth-account-form',
  PROFILE_SETTINGS = 'profile-settings-form',
  DELETE_ACCOUNT = 'delete-account-form',
}

export type AuthModalProps = BaseModalProps<AuthModalPayload>;

export function AuthModal({ isOpen, isPrompt, onClose, onResolve, payload, onExitComplete }: AuthModalProps) {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const triggerToast = useToast((s) => s.triggerToast);
  const reason = payload?.reason;
  const isAuthGate = Boolean(isPrompt);

  // Track sub-component busy and profile dirty states
  const [isFormBusy, setIsFormBusy] = useState(false);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [canConfirmDelete, setCanConfirmDelete] = useState(false);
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
    setIsProfileDirty(false);
    setCarryEmail('');
    setMode(AuthModalMode.LOGIN);
  };

  const actionLogout = () => {
    if (isBusy) {
      return;
    }
    logout();
    actionLoggedOut();
    triggerToast('Logged out', 'Switched to guest session.', ToastVariant.INFO);
  };

  const listenBusyChange = (busy: boolean) => {
    setIsFormBusy(busy);
  };

  const listenProfileDirtyChange = (dirty: boolean) => {
    setIsProfileDirty(dirty);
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

  const actionOpenDeleteAccount = () => {
    if (isBusy) {
      return;
    }
    setCanConfirmDelete(false);
    setIsProfileDirty(false);
    setIsFormBusy(false);
    setMode(AuthModalMode.DELETE_ACCOUNT);
  };

  const actionBackToProfile = () => {
    if (isBusy) {
      return;
    }
    setCanConfirmDelete(false);
    setIsFormBusy(false);
    setMode(AuthModalMode.INFO);
  };

  const listenCanConfirmDeleteChange = (canConfirm: boolean) => {
    setCanConfirmDelete(canConfirm);
  };

  const isProfileMode = Boolean(user && !isAuthGate && mode === AuthModalMode.INFO);
  const isDeleteAccountMode = Boolean(user && !isAuthGate && mode === AuthModalMode.DELETE_ACCOUNT);
  const isResetPasswordMode = mode === AuthModalMode.RESET_PASSWORD;

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Icon icon={ShieldCheck} size={IconSize.LG} />}
      title={
        isDeleteAccountMode
          ? 'Delete Account'
          : isProfileMode
            ? 'Identity & Account'
            : isResetPasswordMode
              ? 'Reset Password'
              : mode === AuthModalMode.REGISTER
                ? 'Create Account'
                : 'Sign In to Tonite'
      }
      subtitle={
        isDeleteAccountMode
          ? 'Confirm your email address to permanently scrub your personal data.'
          : isProfileMode
            ? 'Choose how you appear on Tonite.'
            : isResetPasswordMode
              ? 'Enter your email for a 6-digit code to choose a new password.'
              : 'Sign in or register free to post evening plans, +1 activities, and customize your persona.'
      }
      footer={
        isDeleteAccountMode ? (
          <Row justify={LayoutJustify.END} sm fullWidth>
            <Button
              type="submit"
              form={AuthFormId.DELETE_ACCOUNT}
              variant={ButtonVariant.DANGER}
              size={ButtonSize.SM}
              disabled={isBusy || !canConfirmDelete}
              isLoading={isBusy}
              leftIcon={<Icon icon={Trash2} size={IconSize.SM} />}
            >
              {isBusy ? 'Deleting...' : 'Permanently Delete Account'}
            </Button>
          </Row>
        ) : isProfileMode ? (
          <Row between sm fullWidth>
            <Button
              type="button"
              variant={ButtonVariant.GHOST}
              size={ButtonSize.SM}
              disabled={isBusy}
              onClick={actionLogout}
              leftIcon={<Icon icon={LogOut} size={IconSize.SM} />}
            >
              Log Out
            </Button>
            <Button
              type="submit"
              form={AuthFormId.PROFILE_SETTINGS}
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy || !isProfileDirty}
              isLoading={isBusy}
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
                    ? 'Sign In'
                    : 'Create Account'}
            </Button>
          </Row>
        )
      }
    >
      {/* Authenticated User Delete Account or Profile View */}
      {isDeleteAccountMode ? (
        <DeleteAccountForm
          formId={AuthFormId.DELETE_ACCOUNT}
          onBack={actionBackToProfile}
          onDeleted={actionLoggedOut}
          onSubmittingChange={listenBusyChange}
          onCanConfirmChange={listenCanConfirmDeleteChange}
        />
      ) : isProfileMode ? (
        <UserProfileView
          formId={AuthFormId.PROFILE_SETTINGS}
          onSavingChange={listenBusyChange}
          onDirtyChange={listenProfileDirtyChange}
          onRequestDeleteAccount={actionOpenDeleteAccount}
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
