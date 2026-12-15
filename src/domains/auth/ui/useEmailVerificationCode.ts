import { useCallback, useEffect, useState } from 'react';
import { useIsMounted } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { TOAST_TIMING, ToastVariant, VerificationPurpose } from '#shared/types';
import { authApi } from '../services/authApi';
import { resolveAuthError } from '../utils/authErrors';

export interface UseEmailVerificationCodeOptions {
  purpose: VerificationPurpose;
  sentToastTitle: string;
  getSentToastDescription: (email: string) => string;
  errorFallback: string;
}

export type SendVerificationCodeOutcome = { ok: true } | { ok: false; message: string };

/**
 * Shared state and 60-second cooldown workflow for requesting 6-digit email verification codes
 * across RegisterForm, LoginForm (email code), and ResetPasswordForm.
 */
export function useEmailVerificationCode({
  purpose,
  sentToastTitle,
  getSentToastDescription,
  errorFallback,
}: UseEmailVerificationCodeOptions) {
  const triggerToast = useToast((s) => s.triggerToast);
  const isMounted = useIsMounted();
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [deliveryNotice, setDeliveryNotice] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const sendCode = useCallback(
    async (cleanEmail: string): Promise<SendVerificationCodeOutcome> => {
      setDeliveryNotice(undefined);
      setSendingCode(true);

      const res = await authApi.sendVerificationCode(cleanEmail, purpose);
      if (!isMounted()) {
        // Component unmounted while in-flight; avoid setting state, toasts, or caller form errors
        return { ok: true };
      }
      setSendingCode(false);

      if (!res.ok) {
        const resolved = resolveAuthError(res.error, errorFallback);
        const message = resolved.message || errorFallback;
        triggerToast('Could not send code', message, ToastVariant.ERROR);
        if (res.error.data?.retryAfter) {
          setResendCooldown(res.error.data.retryAfter);
        }
        return { ok: false, message };
      }

      setCodeSent(true);
      setResendCooldown(60);
      if (res.data.deliveryWarning) {
        setDeliveryNotice(res.data.deliveryWarning);
      }
      triggerToast(sentToastTitle, getSentToastDescription(cleanEmail), ToastVariant.INFO, {
        duration: TOAST_TIMING.PERSISTENT_NOTICE,
      });
      return { ok: true };
    },
    [purpose, sentToastTitle, getSentToastDescription, errorFallback, triggerToast, isMounted],
  );

  const reset = useCallback(() => {
    setCodeSent(false);
    setResendCooldown(0);
    setDeliveryNotice(undefined);
  }, []);

  return {
    sendingCode,
    codeSent,
    resendCooldown,
    deliveryNotice,
    sendCode,
    reset,
  };
}
