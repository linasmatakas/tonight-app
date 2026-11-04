import React from 'react';
import {
  User,
  AvatarSize,
  AvatarColor,
  BadgeVariant,
  BadgeSize,
  type FormFieldBindingProps,
} from '#shared/types';
import { useFormFieldProps } from '#shared/hooks';
import { Avatar, Badge } from '#shared/ui';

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
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar
            name={authorName}
            color={user?.avatarColor || AvatarColor.VIOLET}
            size={AvatarSize.SM}
            isAnonymous={postWithAlias}
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-zinc-200 truncate">
                {postWithAlias
                  ? (user?.anonymousAlias || 'Anonymous Owl')
                  : (user?.displayName || user?.email?.split('@')[0] || 'Member')}
              </span>
              <Badge
                variant={postWithAlias ? BadgeVariant.VIOLET : BadgeVariant.EMERALD}
                size={BadgeSize.XS}
              >
                {postWithAlias ? 'Alias Active' : 'Display Name'}
              </Badge>
            </div>
            <span className="text-[10px] text-zinc-400">
              {postWithAlias
                ? 'Posted under your private alias. Your real identity remains private.'
                : 'Posted under your public display name. Updates automatically if changed.'}
            </span>
          </div>
        </div>

        {/* Toggle Alias On / Off */}
        <button
          {...controlProps}
          name={name}
          type="button"
          role="switch"
          aria-checked={postWithAlias}
          aria-label="Use anonymous alias for this plan"
          disabled={disabled}
          onClick={actionToggleAlias}
          className={`relative shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 ${
            disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
          } ${
            postWithAlias
              ? 'border-indigo-500/40 bg-indigo-950/30 text-indigo-300 hover:bg-indigo-950/50'
              : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
          }`}
          title={
            postWithAlias
              ? 'Click to turn off alias and post with display name'
              : 'Click to use your anonymous alias'
          }
        >
          {postWithAlias ? 'Turn Off Alias' : 'Use Alias'}
        </button>
      </div>
    </div>
  );
}
