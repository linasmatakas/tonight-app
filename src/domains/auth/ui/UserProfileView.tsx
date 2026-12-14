import React, { useState, useEffect } from 'react';
import { RefreshCw, Trash2, User as UserIcon, VenetianMask } from 'lucide-react';
import { useAppForm, useAsyncBusy, useFormFieldValue, useIsMounted } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { useAuth } from '../store/useAuth';
import {
  AuthFormField,
  ToastVariant,
  ButtonVariant,
  ButtonSize,
  LabelVariant,
  LabelSize,
  LabelAsTag,
  AvatarSize,
  AvatarColor,
  IconSize,
  IconTone,
  type FormFieldBinding,
  type FormFieldStore,
} from '#shared/types';
import { updateProfileSchema } from '#shared/schemas/auth';
import {
  Form,
  Button,
  Icon,
  IconButton,
  InputField,
  Label,
  Toggle,
  Avatar,
  Card,
  Divider,
  Section,
  FormErrorBanner,
  Stack,
  Row,
} from '#shared/ui';

export interface UserProfileViewProps {
  onRequestDeleteAccount?: () => void;
  formId?: string;
  onSavingChange?: (saving: boolean) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ProfileIdentityCardProps {
  displayNameStore: FormFieldStore<string>;
  aliasStore: FormFieldStore<string>;
  useAliasField: FormFieldBinding<boolean | undefined>;
  fallbackDisplayName?: string;
  fallbackAlias?: string;
  fallbackEmailPrefix?: string;
  avatarColor?: AvatarColor;
  disabled?: boolean;
}

function ProfileIdentityCard({
  displayNameStore,
  aliasStore,
  useAliasField,
  fallbackDisplayName,
  fallbackAlias,
  fallbackEmailPrefix,
  avatarColor,
  disabled,
}: ProfileIdentityCardProps) {
  const displayName = useFormFieldValue(displayNameStore);
  const anonymousAlias = useFormFieldValue(aliasStore);
  const useAlias = useFormFieldValue(useAliasField.fieldStore);

  const isAliasActive = useAlias !== false;
  const currentPostingName = isAliasActive
    ? anonymousAlias || fallbackAlias
    : displayName || fallbackDisplayName || fallbackEmailPrefix;

  return (
    <Card compact>
      <Row between sm>
        <Row md className="min-w-0">
          <Avatar
            name={currentPostingName || 'Member'}
            color={avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.LG}
            isAnonymous={isAliasActive}
          />
          <Stack xs className="min-w-0">
            <Label as={LabelAsTag.SPAN} variant={LabelVariant.MUTED} size={LabelSize.XS}>
              Posting As
            </Label>
            <h3 className="text-subheading font-bold text-content-primary truncate">{currentPostingName}</h3>
          </Stack>
        </Row>

        <Toggle
          {...useAliasField}
          inline
          disabled={disabled}
          activeText="Alias ON"
          inactiveText="Alias OFF"
          aria-label="Use anonymous alias"
        />
      </Row>
    </Card>
  );
}

export function UserProfileView({
  onRequestDeleteAccount,
  formId,
  onSavingChange,
  onDirtyChange,
}: UserProfileViewProps) {
  const user = useAuth((s) => s.user);
  const updateProfile = useAuth((s) => s.updateProfile);
  const regenerateAlias = useAuth((s) => s.regenerateAlias);
  const triggerToast = useToast((s) => s.triggerToast);
  const isMounted = useIsMounted();
  const { isBusy: isRerolling, run: runRerollAlias } = useAsyncBusy();

  const [generalError, setGeneralError] = useState<string | undefined>(undefined);

  const form = useAppForm({
    schema: updateProfileSchema,
    defaultValues: {
      displayName: user?.displayName || '',
      anonymousAlias: user?.anonymousAlias || '',
      useAlias: user?.useAlias !== false,
    },
  });

  const { isSubmitting, isDisabled } = form;
  const isDirty = form.useDirty();

  useEffect(() => {
    onSavingChange?.(isSubmitting || isRerolling);
  }, [isSubmitting, isRerolling, onSavingChange]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const actionSaveProfile = form.handleSubmit(async (data) => {
    setGeneralError(undefined);

    const res = await updateProfile({
      displayName: data.displayName,
      anonymousAlias: data.anonymousAlias,
      useAlias: data.useAlias !== false,
    });

    if (!isMounted()) {
      return;
    }

    if (!res.ok) {
      const targetField: AuthFormField = res.field || AuthFormField.GENERAL;
      if (targetField === AuthFormField.DISPLAY_NAME) {
        form.setError('displayName', { message: res.error || 'Display name conflict' });
      } else if (targetField === AuthFormField.ALIAS) {
        form.setError('anonymousAlias', { message: res.error || 'Alias conflict' });
      } else {
        setGeneralError(res.error || 'Failed to update profile.');
      }
      triggerToast('Could not save profile', res.error || 'Failed to update profile.', ToastVariant.ERROR);
    } else {
      form.reset(data);
      triggerToast('Profile saved! ✨', 'Updated identity and refreshed activities.', ToastVariant.SUCCESS);
    }
  });

  const actionRerollAlias = async () => {
    await runRerollAlias(async () => {
      form.clearErrors('anonymousAlias');
      const res = await regenerateAlias();
      if (!isMounted()) {
        return;
      }

      if (res.ok) {
        // regenerateAlias persists the new alias immediately on the server; avoid falsely marking the form dirty.
        if (!form.getIsDirty()) {
          form.reset({
            displayName: form.getValue('displayName'),
            anonymousAlias: res.alias,
            useAlias: form.getValue('useAlias'),
          });
        } else {
          form.setValue('anonymousAlias', res.alias, { shouldDirty: false });
        }
        triggerToast('Generated new alias! ✨', res.alias, ToastVariant.SUCCESS);
      } else {
        triggerToast(
          'Could not roll alias',
          res.error || 'Failed to generate a new alias. Please try again.',
          ToastVariant.ERROR,
        );
      }
    });
  };

  return (
    <Form id={formId} onSubmit={actionSaveProfile}>
      <FormErrorBanner message={generalError} />

      {/* Identity Status Card with Inline Alias Switch */}
      <ProfileIdentityCard
        displayNameStore={form.getFieldStore('displayName')}
        aliasStore={form.getFieldStore('anonymousAlias')}
        useAliasField={form.getField('useAlias')}
        fallbackDisplayName={user?.displayName}
        fallbackAlias={user?.anonymousAlias}
        fallbackEmailPrefix={user?.email?.split('@')[0]}
        avatarColor={user?.avatarColor}
        disabled={isDisabled}
      />

      {/* Profile Editing Form Fields */}
      <Stack md>
        <InputField
          {...form.getField('displayName')}
          type="text"
          label="Display Name"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={UserIcon} size={IconSize.MD} tone={IconTone.MUTED} />}
          placeholder="e.g. Alex Rivera"
          hint="Updating this also updates your non-anonymous posts."
        />

        <InputField
          {...form.getField('anonymousAlias')}
          type="text"
          label="Anonymous Alias"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          leftElement={<Icon icon={VenetianMask} size={IconSize.MD} tone={IconTone.MUTED} />}
          rightElement={
            <IconButton
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              disabled={isDisabled || isRerolling}
              isLoading={isRerolling}
              onClick={actionRerollAlias}
              aria-label="Generate random alias"
              title="Generate random alias"
              icon={<Icon icon={RefreshCw} size={IconSize.MD} />}
            />
          }
          placeholder="e.g. Neon Flâneur #18"
        />

        <Section title="Account & Access" collapsible divided>
          <Card compact>
            <Stack sm>
              <Stack xs>
                <Label as={LabelAsTag.SPAN} variant={LabelVariant.UPPERCASE_MUTED} size={LabelSize.XS}>
                  Account Email
                </Label>
                <p className="text-body-small text-content-secondary font-mono">{user?.email}</p>
              </Stack>

              {onRequestDeleteAccount && (
                <>
                  <Divider />
                  <Row between sm>
                    <span className="text-caption text-content-muted">Permanently remove your account</span>
                    <Button
                      type="button"
                      variant={ButtonVariant.DANGER}
                      size={ButtonSize.XS}
                      disabled={isDisabled}
                      onClick={onRequestDeleteAccount}
                      leftIcon={<Icon icon={Trash2} size={IconSize.XS} />}
                      className="shrink-0"
                    >
                      Delete Account
                    </Button>
                  </Row>
                </>
              )}
            </Stack>
          </Card>
        </Section>
      </Stack>
    </Form>
  );
}
