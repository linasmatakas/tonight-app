import React, { useState } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useModal } from '#shared/store/ui';
import { useAuth } from '../store/useAuth';
import {
  AuthModalMode,
  AuthModalPayload,
  BaseModalProps,
  ModalMaxWidth,
  ModalType,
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

export type AuthModalProps = BaseModalProps<AuthModalPayload>;

export function AuthModal({ isOpen, onClose, payload, onExitComplete }: AuthModalProps) {
  const detachAuthGate = useModal((s) => s.detachAuthGate);
  const cancelAuthGate = useModal((s) => s.cancelAuthGate);
  const user = useAuth((s) => s.user);
  const reason = payload?.reason;
  const gateId = payload?.gateId;
  const afterAuth = payload?.afterAuth;
  const isAuthGate = gateId !== undefined;

  // Track sub-component busy/dirty states and post-auth continuation state
  const [isFormBusy, setIsFormBusy] = useState(false);
  const [isContinuingAuth, setIsContinuingAuth] = useState(false);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const isBusy = isFormBusy || isContinuingAuth;

  // Guests always land on Sign In; authenticated members open Account & Identity Settings.
  const [mode, setMode] = useState<AuthModalMode>(() =>
    user && !isAuthGate ? AuthModalMode.INFO : AuthModalMode.LOGIN,
  );

  const actionClose = () => {
    if (isBusy) {
      return;
    }
    const restored = cancelAuthGate(gateId);
    if (!restored) {
      onClose();
    }
  };

  const actionAuthSuccess = async () => {
    const finishGate = detachAuthGate(gateId);
    if (afterAuth) {
      setIsContinuingAuth(true);
      try {
        await afterAuth();
      } catch {
        // Post-auth continuation handles its own user-facing errors; ensure modal closes cleanly.
      } finally {
        finishGate();
        setIsContinuingAuth(false);
        if (useModal.getState().activeModal?.type === ModalType.AUTH) {
          onClose();
        }
      }
      return;
    }

    finishGate();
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

  const isProfileMode = Boolean(user && !isAuthGate && mode === AuthModalMode.INFO);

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
          : mode === AuthModalMode.REGISTER
            ? 'Create Account'
            : 'Sign In to Tonight'
      }
      subtitle={
        isProfileMode
          ? 'Manage your unique display name, unique alias, and privacy preferences.'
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
              {isBusy ? 'Please wait...' : mode === AuthModalMode.LOGIN ? 'Sign In' : 'Verify & Create Account'}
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

          {/* Login or Register Form */}
          {mode === AuthModalMode.LOGIN ? (
            <LoginForm
              formId={AuthFormId.ACCOUNT}
              onSuccess={actionAuthSuccess}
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
