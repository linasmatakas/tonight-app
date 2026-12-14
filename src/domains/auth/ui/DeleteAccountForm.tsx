import React, { useEffect, useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { useAppForm } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { deleteAccountRequestSchema } from '#shared/schemas/auth';
import {
  ButtonSize,
  ButtonVariant,
  IconSize,
  IconTone,
  LabelVariant,
  NoticeVariant,
  ToastVariant,
} from '#shared/types';
import { Button, Form, FormErrorBanner, Icon, InputField, Notice, Row, Stack } from '#shared/ui';
import { useAuth } from '../store/useAuth';

export interface DeleteAccountFormProps {
  formId?: string;
  onBack: () => void;
  onDeleted: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
  onCanConfirmChange?: (canConfirm: boolean) => void;
}

export function DeleteAccountForm({
  formId,
  onBack,
  onDeleted,
  onSubmittingChange,
  onCanConfirmChange,
}: DeleteAccountFormProps) {
  const user = useAuth((s) => s.user);
  const deleteAccount = useAuth((s) => s.deleteAccount);
  const triggerToast = useToast((s) => s.triggerToast);
  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const form = useAppForm({
    schema: deleteAccountRequestSchema,
    defaultValues: {
      confirmEmail: '',
    },
  });

  const { isSubmitting, isDisabled } = form;
  const confirmEmail = form.useFieldValue('confirmEmail');
  const accountEmail = (user?.email ?? '').trim();
  const isEmailMatched = accountEmail.length > 0 && confirmEmail.trim().toLowerCase() === accountEmail.toLowerCase();

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  useEffect(() => {
    onCanConfirmChange?.(isEmailMatched);
  }, [isEmailMatched, onCanConfirmChange]);

  const actionSubmit = form.handleSubmit(async (data) => {
    setGeneralError(undefined);
    if (!isEmailMatched) {
      form.setError('confirmEmail', { message: 'Entered email does not match your account email.' });
      return;
    }

    const res = await deleteAccount(data.confirmEmail);
    if (!res.ok) {
      setGeneralError(res.error);
      triggerToast('Could not delete account', res.error, ToastVariant.ERROR);
      return;
    }

    onDeleted();
    triggerToast(
      'Account deleted',
      'Your personal details have been permanently removed and your session closed.',
      ToastVariant.INFO,
    );
  });

  return (
    <Form id={formId} onSubmit={actionSubmit}>
      <Row sm>
        <Button
          type="button"
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          compact
          disabled={isDisabled}
          onClick={onBack}
          leftIcon={<Icon icon={ArrowLeft} size={IconSize.XS} />}
        >
          Back to Identity & Account
        </Button>
      </Row>

      <Notice variant={NoticeVariant.DANGER} title="This action cannot be undone">
        <Stack xs>
          <p>Deleting your account permanently removes all of your personal information with no recovery option:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Your email, display name, password, sessions, and notification/push settings are scrubbed.</li>
            <li>Your active +1s on tonight&apos;s plans are removed.</li>
            <li>
              Existing and shared plans remain intact for other attendees under an anonymized{' '}
              <strong>Former Night Owl</strong> author.
            </li>
          </ul>
        </Stack>
      </Notice>

      <InputField
        {...form.getField('confirmEmail')}
        type="email"
        label="Confirm Your Account Email"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        leftElement={<Icon icon={Mail} size={IconSize.MD} tone={IconTone.MUTED} />}
      />

      <FormErrorBanner message={generalError} />
    </Form>
  );
}
