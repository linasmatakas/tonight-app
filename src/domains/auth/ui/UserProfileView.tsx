import React, { useState, useEffect } from 'react';
import { LogOut, Sparkles, CheckCircle2, User as UserIcon, RefreshCw, Trash2 } from 'lucide-react';
import { useAppForm, useFormFieldValue } from '#shared/hooks/ui';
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
  BadgeVariant,
  BadgeSize,
  AvatarSize,
  AvatarColor,
  NoticeVariant,
  IconSize,
  IconTone,
  LayoutAlign,
  type FormFieldStore,
} from '#shared/types';
import { updateProfileSchema } from '#shared/schemas/auth';
import {
  Form,
  Button,
  Icon,
  InputField,
  Label,
  Toggle,
  Badge,
  Avatar,
  Card,
  Notice,
  FormErrorBanner,
  Stack,
  Row,
} from '#shared/ui';

export interface UserProfileViewProps {
  onLoggedOut: () => void;
  onRequestDeleteAccount?: () => void;
  formId?: string;
  onSavingChange?: (saving: boolean) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ProfileIdentityCardProps {
  displayNameStore: FormFieldStore<string>;
  aliasStore: FormFieldStore<string>;
  useAliasStore: FormFieldStore<boolean | undefined>;
  fallbackDisplayName?: string;
  fallbackAlias?: string;
  fallbackEmailPrefix?: string;
  avatarColor?: AvatarColor;
  disabled?: boolean;
  onLogout: () => void;
}

function ProfileIdentityCard({
  displayNameStore,
  aliasStore,
  useAliasStore,
  fallbackDisplayName,
  fallbackAlias,
  fallbackEmailPrefix,
  avatarColor,
  disabled,
  onLogout,
}: ProfileIdentityCardProps) {
  const displayName = useFormFieldValue(displayNameStore);
  const anonymousAlias = useFormFieldValue(aliasStore);
  const useAlias = useFormFieldValue(useAliasStore);

  const isAliasActive = useAlias !== false;
  const currentPostingName = isAliasActive
    ? anonymousAlias || fallbackAlias
    : displayName || fallbackDisplayName || fallbackEmailPrefix;

  return (
    <Card compact>
      <Row between>
        <Row md>
          <Avatar
            name={currentPostingName || 'Member'}
            color={avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.LG}
            isAnonymous={isAliasActive}
          />
          <Stack xs>
            <Row sm>
              <Label as={LabelAsTag.SPAN} variant={LabelVariant.MUTED} size={LabelSize.XS}>
                Posting As:
              </Label>
              <Badge variant={isAliasActive ? BadgeVariant.ACCENT : BadgeVariant.SUCCESS} size={BadgeSize.XS}>
                {isAliasActive ? 'Anonymous Alias Active' : 'Display Name Active'}
              </Badge>
            </Row>
            <h3 className="text-subheading font-bold text-content-primary">{currentPostingName}</h3>
          </Stack>
        </Row>

        <Button
          type="button"
          variant={ButtonVariant.DANGER}
          size={ButtonSize.XS}
          onClick={onLogout}
          disabled={disabled}
          leftIcon={<Icon icon={LogOut} size={IconSize.SM} />}
          title="Switch to guest or another account"
        >
          <span className="hidden sm:inline">Log Out</span>
        </Button>
      </Row>
    </Card>
  );
}

export function UserProfileView({
  onLoggedOut,
  onRequestDeleteAccount,
  formId,
  onSavingChange,
  onDirtyChange,
}: UserProfileViewProps) {
  const user = useAuth((s) => s.user);
  const updateProfile = useAuth((s) => s.updateProfile);
  const logout = useAuth((s) => s.logout);
  const regenerateAlias = useAuth((s) => s.regenerateAlias);
  const triggerToast = useToast((s) => s.triggerToast);

  // Success message and general server errors
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | undefined>(undefined);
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
  const useAlias = form.useFieldValue('useAlias');

  useEffect(() => {
    onSavingChange?.(isSubmitting);
  }, [isSubmitting, onSavingChange]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const actionSaveProfile = form.handleSubmit(async (data) => {
    setGeneralError(undefined);
    setProfileSuccessMsg(undefined);

    const res = await updateProfile({
      displayName: data.displayName,
      anonymousAlias: data.anonymousAlias,
      useAlias: data.useAlias !== false,
    });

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
      setProfileSuccessMsg('Profile updated! Names and historic posts synchronized.');
      triggerToast('Profile saved! ✨', 'Updated identity and refreshed activities.', ToastVariant.SUCCESS);
    }
  });

  const actionRerollAlias = async () => {
    form.clearErrors('anonymousAlias');
    const res = await regenerateAlias();
    if (res.ok) {
      form.setValue('anonymousAlias', res.alias);
      triggerToast('Generated new unique alias! ✨', res.alias, ToastVariant.SUCCESS);
    } else {
      triggerToast(
        'Could not roll alias',
        res.error || 'Failed to generate a new alias. Please try again.',
        ToastVariant.ERROR,
      );
    }
  };

  const actionLogout = () => {
    logout();
    onLoggedOut();
    triggerToast('Logged out', 'Switched to guest session.', ToastVariant.INFO);
  };

  return (
    <Form id={formId} onSubmit={actionSaveProfile}>
      {profileSuccessMsg && (
        <Notice variant={NoticeVariant.SUCCESS} compact>
          {profileSuccessMsg}
        </Notice>
      )}

      <FormErrorBanner message={generalError} />

      {/* Identity Status Card */}
      <ProfileIdentityCard
        displayNameStore={form.getFieldStore('displayName')}
        aliasStore={form.getFieldStore('anonymousAlias')}
        useAliasStore={form.getFieldStore('useAlias')}
        fallbackDisplayName={user?.displayName}
        fallbackAlias={user?.anonymousAlias}
        fallbackEmailPrefix={user?.email?.split('@')[0]}
        avatarColor={user?.avatarColor}
        disabled={isDisabled}
        onLogout={actionLogout}
      />

      {/* Profile Editing Form Fields */}
      <Stack md>
        {/* Account Email & Verification Status */}
        <Card compact>
          <Stack xs>
            <Row sm>
              <Label as={LabelAsTag.SPAN} variant={LabelVariant.SECONDARY} size={LabelSize.XS}>
                Account Email
              </Label>
              <Badge
                variant={BadgeVariant.SUCCESS}
                size={BadgeSize.XS}
                leftIcon={<Icon icon={CheckCircle2} size={IconSize.XS} />}
              >
                Verified
              </Badge>
            </Row>
            <p className="text-body-small text-content-secondary font-mono">{user?.email}</p>
          </Stack>
        </Card>

        {/* Turn Off / On Alias Toggle */}
        <Toggle
          {...form.getField('useAlias')}
          label="Use Anonymous Alias"
          hint={
            useAlias !== false
              ? 'Active: New posts will display your unique nocturnal alias.'
              : 'Turned Off: New posts will display your unique display name.'
          }
          activeText="Alias ON"
          inactiveText="Alias OFF"
        />

        {/* Display Name Field */}
        <InputField
          {...form.getField('displayName')}
          type="text"
          label="Display Name (Unique)"
          labelVariant={LabelVariant.UPPERCASE}
          labelExtra={<span className="text-caption">1 per user • Changeable</span>}
          leftElement={<Icon icon={UserIcon} size={IconSize.MD} tone={IconTone.MUTED} />}
          placeholder="e.g. Alex Rivera"
          hint="Must be unique across all users and not clash with anyone's alias. If you change this, your past and current posts made without an alias update automatically!"
        />

        {/* Anonymous Alias Field */}
        <Stack xs>
          <Row align={LayoutAlign.START} sm>
            <div className="flex-1">
              <InputField
                {...form.getField('anonymousAlias')}
                type="text"
                label="Anonymous Alias (Unique)"
                labelVariant={LabelVariant.UPPERCASE}
                labelExtra={<span className="text-caption">Unique to you • Changeable</span>}
                leftElement={<Icon icon={Sparkles} size={IconSize.MD} tone={IconTone.MUTED} />}
                placeholder="e.g. Neon Flâneur #18"
              />
            </div>
            <div className="pt-6">
              <Button
                type="button"
                variant={ButtonVariant.ACCENT_SOFT}
                size={ButtonSize.SM}
                disabled={isDisabled}
                onClick={actionRerollAlias}
                title="Generate a guaranteed conflict-free random nocturnal alias"
                leftIcon={<Icon icon={RefreshCw} size={IconSize.SM} />}
                className="shrink-0 h-control"
              >
                Reroll
              </Button>
            </div>
          </Row>
          <p className="text-body-muted leading-relaxed">
            Must be unique across all users and cannot match anyone's display name.
          </p>
        </Stack>

        {onRequestDeleteAccount && (
          <Row between sm className="pt-2 border-t border-line-subtle">
            <span className="text-caption text-content-muted">Want to permanently remove your account?</span>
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
        )}
      </Stack>
    </Form>
  );
}
