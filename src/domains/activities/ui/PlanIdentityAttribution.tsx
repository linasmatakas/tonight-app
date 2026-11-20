import React from 'react';
import {
  User,
  AvatarSize,
  AvatarColor,
  BadgeVariant,
  BadgeSize,
  ButtonVariant,
  ButtonSize,
  type FormFieldBindingProps,
} from '#shared/types';
import { useFormFieldProps } from '#shared/hooks/ui';
import { Avatar, Badge, Button, Card, Row, Stack } from '#shared/ui';

export interface PlanIdentityAttributionProps extends FormFieldBindingProps<boolean> {
  user?: User;
}

export function PlanIdentityAttribution(props: PlanIdentityAttributionProps): React.ReactElement {
  const { controlProps, restProps } = useFormFieldProps(props);
  const { user, name, value: postWithAlias = true, disabled, onChange } = restProps;
  const authorName =
    (postWithAlias
      ? user?.anonymousAlias
      : (user?.displayName || user?.email?.split('@')[0])) || 'A';

  const actionToggleAlias = () => {
    if (!disabled) {
      onChange?.(!postWithAlias);
    }
  };

  return (
    <Card compact>
      <Row between md>
        <Row sm className="min-w-0">
          <Avatar
            name={authorName}
            color={user?.avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.SM}
            isAnonymous={postWithAlias}
          />
          <Stack none className="min-w-0">
            <Row xs wrap>
              <span className="text-body-strong truncate">
                {postWithAlias
                  ? (user?.anonymousAlias || 'Anonymous Owl')
                  : (user?.displayName || user?.email?.split('@')[0] || 'Member')}
              </span>
              <Badge
                variant={postWithAlias ? BadgeVariant.ACCENT : BadgeVariant.SUCCESS}
                size={BadgeSize.XS}
              >
                {postWithAlias ? 'Alias Active' : 'Display Name'}
              </Badge>
            </Row>
            <span className="text-caption">
              {postWithAlias
                ? 'Posted under your private alias. Your real identity remains private.'
                : 'Posted under your public display name. Updates automatically if changed.'}
            </span>
          </Stack>
        </Row>

        {/* Toggle Alias On / Off */}
        <Button
          {...controlProps}
          name={name}
          role="switch"
          aria-checked={postWithAlias}
          aria-label="Use anonymous alias for this plan"
          variant={postWithAlias ? ButtonVariant.ACCENT_SOFT : ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          compact
          disabled={disabled}
          onClick={actionToggleAlias}
          className="shrink-0"
          title={
            postWithAlias
              ? 'Click to turn off alias and post with display name'
              : 'Click to use your anonymous alias'
          }
        >
          {postWithAlias ? 'Turn Off Alias' : 'Use Alias'}
        </Button>
      </Row>
    </Card>
  );
}
