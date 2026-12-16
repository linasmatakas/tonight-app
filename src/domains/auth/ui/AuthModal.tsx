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

const AUTH_MODAL_COPY: Record<AuthModalMode, { title: string; subtitle: string }> = {
  [AuthModalMode.LOGIN]: {
    title: 'Sign In to Tonite',
    subtitle: 'Sign in or register free to post evening plans, +1 activities, and customize your persona.',
  },
  [AuthModalMode.REGISTER]: {
    title: 'Create Account',
    subtitle: 'Sign in or register free to post evening plans, +1 activities, and customize your persona.',
  },
  [AuthModalMode.RESET_PASSWORD]: {
    title: 'Reset Password',
    subtitle: 'Enter your email for a 6-digit code to choose a new password.',
  },
  [AuthModalMode.INFO]: {
    title: 'Identity & Account',
    subtitle: 'Choose how you appear on Tonite.',
  },
  [AuthModalMode.DELETE_ACCOUNT]: {
    title: 'Delete Account',
    subtitle: 'Confirm your email address to permanently scrub your personal data.',
  },
};

function resolveActiveMode(mode: AuthModalMode, isAuthenticatedProfileAllowed: boolean): AuthModalMode {
  if (!isAuthenticatedProfileAllowed && (mode === AuthModalMode.INFO || mode === AuthModalMode.DELETE_ACCOUNT)) {
    return AuthModalMode.LOGIN;
  }
  return mode;
}

function getGuestSubmitLabel(mode: AuthModalMode, isBusy: boolean): string {
  if (isBusy) {
    return 'Please wait...';
  }
  switch (mode) {
    case AuthModalMode.RESET_PASSWORD:
      return 'Reset Password & Sign In';
    case AuthModalMode.REGISTER:
      return 'Create Account';
    default:
      return 'Sign In';
  }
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

  // Guests and auth prompts always land on Sign In; authenticated members open Identity & Account.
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

  const activeMode = resolveActiveMode(mode, Boolean(user && !isAuthGate));
  const { title, subtitle } = AUTH_MODAL_COPY[activeMode];

  const renderFooter = (): React.ReactNode => {
    switch (activeMode) {
      case AuthModalMode.DELETE_ACCOUNT:
        return (
          <Row key={AuthModalMode.DELETE_ACCOUNT} justify={LayoutJustify.END} sm fullWidth>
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
        );
      case AuthModalMode.INFO:
        return (
          <Row key={AuthModalMode.INFO} between sm fullWidth>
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
        );
      default:
        return (
          <Row key={activeMode} justify={LayoutJustify.END} sm fullWidth>
            <Button
              type="submit"
              form={AuthFormId.ACCOUNT}
              variant={ButtonVariant.PRIMARY}
              size={ButtonSize.SM}
              disabled={isBusy}
              isLoading={isBusy}
            >
              {getGuestSubmitLabel(activeMode, isBusy)}
            </Button>
          </Row>
        );
    }
  };

  const renderGuestForm = (): React.ReactNode => {
    switch (activeMode) {
      case AuthModalMode.RESET_PASSWORD:
        return (
          <ResetPasswordForm
            initialEmail={carryEmail}
            formId={AuthFormId.ACCOUNT}
            onSuccess={actionAuthSuccess}
            onBackToLogin={actionBackToLogin}
            onSubmittingChange={listenBusyChange}
            suppressSuccessToast={isAuthGate}
          />
        );
      case AuthModalMode.REGISTER:
        return (
          <RegisterForm
            formId={AuthFormId.ACCOUNT}
            onSuccess={actionAuthSuccess}
            onSubmittingChange={listenBusyChange}
            suppressSuccessToast={isAuthGate}
          />
        );
      default:
        return (
          <LoginForm
            initialEmail={carryEmail}
            formId={AuthFormId.ACCOUNT}
            onSuccess={actionAuthSuccess}
            onForgotPassword={actionOpenResetPassword}
            onSubmittingChange={listenBusyChange}
            suppressSuccessToast={isAuthGate}
          />
        );
    }
  };

  const renderBody = (): React.ReactNode => {
    switch (activeMode) {
      case AuthModalMode.DELETE_ACCOUNT:
        return (
          <DeleteAccountForm
            formId={AuthFormId.DELETE_ACCOUNT}
            onBack={actionBackToProfile}
            onDeleted={actionLoggedOut}
            onSubmittingChange={listenBusyChange}
            onCanConfirmChange={listenCanConfirmDeleteChange}
          />
        );
      case AuthModalMode.INFO:
        return (
          <UserProfileView
            formId={AuthFormId.PROFILE_SETTINGS}
            onSavingChange={listenBusyChange}
            onDirtyChange={listenProfileDirtyChange}
            onRequestDeleteAccount={actionOpenDeleteAccount}
          />
        );
      default:
        return (
          <Stack md>
            {reason && <AuthSpamWarningBanner reason={reason} />}

            {activeMode !== AuthModalMode.RESET_PASSWORD && (
              <SegmentedControl<AuthModalMode>
                value={activeMode}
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

            {renderGuestForm()}
          </Stack>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Icon icon={ShieldCheck} size={IconSize.LG} />}
      title={title}
      subtitle={subtitle}
      footer={renderFooter()}
    >
      {renderBody()}
    </Modal>
  );
}
