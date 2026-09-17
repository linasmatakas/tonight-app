import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { useAuth, useModal } from '../../../hooks';
import {
  AuthModalMode,
  AuthModalModeEnum,
  ModalType,
} from '../../../types';
import { Modal, Button, SegmentedControl } from '../../ui';
import { AuthSpamWarningBanner } from './AuthSpamWarningBanner';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { UserProfileView } from './UserProfileView';

export const AuthModal: React.FC = () => {
  const { user } = useAuth();
  const { activeModal, closeModal } = useModal();

  const isAuthModalOpen = activeModal?.type === ModalType.AUTH;
  const authPromptReason = activeModal?.type === ModalType.AUTH ? activeModal.payload : undefined;

  // Track sub-component busy states to disable modal close / show loading
  const [isBusy, setIsBusy] = useState(false);

  // 'register' | 'login' | 'info'
  const [mode, setMode] = useState<AuthModalMode>(() =>
    user && !user.isGuest ? AuthModalModeEnum.INFO : AuthModalModeEnum.REGISTER
  );

  const isGuestOrUnauth = !user || user.isGuest;

  // Whenever modal opens or user auth status changes, pick the logical default mode
  useEffect(() => {
    if (!isAuthModalOpen) {
      return;
    }
    if (user && !user.isGuest) {
      setMode(AuthModalModeEnum.INFO);
    } else if (authPromptReason) {
      setMode(AuthModalModeEnum.REGISTER);
    } else {
      setMode(AuthModalModeEnum.LOGIN);
    }
    setIsBusy(false);
  }, [isAuthModalOpen, user, authPromptReason]);

  const handleClose = () => {
    if (isBusy) {
      return;
    }
    closeModal();
  };

  const isProfileMode = Boolean(user && !user.isGuest && mode === AuthModalModeEnum.INFO);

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
        isProfileMode ? (
          <div className="flex items-center justify-between gap-2 w-full">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={handleClose}
              disabled={isBusy}
              className="text-zinc-400 hover:text-white"
            >
              Done
            </Button>
            <Button
              type="submit"
              form="profile-settings-form"
              variant="primary"
              size="sm"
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
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setMode(AuthModalModeEnum.INFO)}
                disabled={isBusy}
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
                disabled={isBusy}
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
              disabled={isBusy}
              isLoading={isBusy}
              className="ml-auto shadow-md shadow-violet-600/30"
            >
              {isBusy
                ? 'Please wait...'
                : mode === AuthModalModeEnum.LOGIN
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
          onSavingChange={setIsBusy}
          onLoggedOut={() => setMode(AuthModalModeEnum.LOGIN)}
        />
      ) : (
        /* Guest / Unauthenticated Flow */
        <div className="space-y-3.5">
          {/* Action-Specific Anti-Spam Warning Banner */}
          {isGuestOrUnauth && authPromptReason && (
            <AuthSpamWarningBanner reason={authPromptReason} />
          )}

          {/* Mode Segmented Control */}
          {isGuestOrUnauth && (
            <SegmentedControl<AuthModalMode>
              value={mode}
              onChange={(val) => setMode(val)}
              fullWidth
              size="sm"
              options={[
                { value: AuthModalModeEnum.REGISTER, label: 'Create Account' },
                { value: AuthModalModeEnum.LOGIN, label: 'Sign In' },
              ]}
            />
          )}

          {/* Login or Register Form */}
          {mode === AuthModalModeEnum.LOGIN ? (
            <LoginForm
              formId="auth-account-form"
              onSuccess={handleClose}
              onSubmittingChange={setIsBusy}
            />
          ) : (
            <RegisterForm
              formId="auth-account-form"
              onSuccess={handleClose}
              onSubmittingChange={setIsBusy}
            />
          )}
        </div>
      )}
    </Modal>
  );
};
