import React from 'react';
import { Info, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { IconSize, IconTone, LayoutAlign, LayoutGap, NoticeVariant } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Icon } from './Icon';
import { Row } from './layout/Row';

export interface NoticeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Semantic callout tone driving background, border, text, and default icon. */
  variant?: NoticeVariant;
  /** Optional bold heading rendered above the body content. */
  title?: React.ReactNode;
  /** Custom leading icon override; defaults to a semantic icon for the active variant. */
  icon?: React.ReactNode;
  /** Reduces padding and font size for compact inline form or card notices. */
  compact?: boolean;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Notice message or structured body content. */
  children?: React.ReactNode;
}

const variantClasses: Record<NoticeVariant, string> = {
  [NoticeVariant.INFO]: 'border-accent-line bg-accent-surface text-accent-content',
  [NoticeVariant.SUCCESS]: 'border-success-line bg-success-surface text-success-content',
  [NoticeVariant.WARNING]: 'border-warning-line bg-warning-surface text-warning-content',
  [NoticeVariant.DANGER]: 'border-danger-line bg-danger-surface text-danger-content',
};

const defaultIcons: Record<NoticeVariant, React.ReactNode> = {
  [NoticeVariant.INFO]: <Icon icon={Info} size={IconSize.MD} tone={IconTone.ACCENT} className="mt-0.5" />,
  [NoticeVariant.SUCCESS]: <Icon icon={CheckCircle2} size={IconSize.MD} tone={IconTone.SUCCESS} className="mt-0.5" />,
  [NoticeVariant.WARNING]: <Icon icon={AlertTriangle} size={IconSize.MD} tone={IconTone.WARNING} className="mt-0.5" />,
  [NoticeVariant.DANGER]: <Icon icon={ShieldAlert} size={IconSize.MD} tone={IconTone.DANGER} className="mt-0.5" />,
};

/**
 * Semantic inline callout container for informational, success, warning,
 * and danger notices powered by theme status tokens.
 */
export function Notice({
  variant = NoticeVariant.INFO,
  title,
  icon,
  compact = false,
  className,
  children,
  ...rest
}: NoticeProps): React.ReactElement {
  return (
    <div
      {...rest}
      role={variant === NoticeVariant.DANGER ? 'alert' : rest.role}
      className={cn(
        'border leading-relaxed',
        compact ? 'rounded-compact p-2.5 text-body-small' : 'rounded-control p-3.5 text-body-small',
        variantClasses[variant],
        className,
      )}
    >
      <Row align={LayoutAlign.START} gap={compact ? LayoutGap.SM : LayoutGap.MD}>
        {icon !== undefined ? icon : defaultIcons[variant]}
        <div className="min-w-0 flex-1">
          {title && <span className="font-semibold block mb-0.5">{title}</span>}
          <div className={title ? 'opacity-90' : undefined}>{children}</div>
        </div>
      </Row>
    </div>
  );
}
