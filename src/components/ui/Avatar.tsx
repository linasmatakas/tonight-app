import React from 'react';
import { User, Shield } from 'lucide-react';
import { AvatarSize, AvatarColor } from '#shared/types';
import { cn } from '#shared/utils/classNames';

export interface AvatarProps {
  /** User display name used for 2-character initials extraction and `alt` text. */
  name?: string;
  /** Optional profile image URL. Falls back to initials or shield icon when omitted. */
  src?: string;
  /** Background color palette for fallback initials or icon. */
  color?: AvatarColor;
  /** Circular dimension and typography scale. */
  size?: AvatarSize;
  /** Replaces user identity with an anonymous shield emblem. */
  isAnonymous?: boolean;
  /** Renders an online (emerald) or offline (zinc) presence dot when defined. */
  isOnline?: boolean;
  /** Additional Tailwind utility classes. */
  className?: string;
  /** Optional hover tooltip text (defaults to `name`). */
  title?: string;
}

const sizeClasses: Record<AvatarSize, { container: string; text: string; icon: string; indicator: string }> = {
  [AvatarSize.XS]: {
    container: 'h-5 w-5',
    text: 'text-micro',
    icon: 'h-3 w-3',
    indicator: 'h-1.5 w-1.5 ring-1',
  },
  [AvatarSize.SM]: {
    container: 'h-6 w-6 sm:h-7 sm:w-7',
    text: 'text-micro sm:text-body-small',
    icon: 'h-3.5 w-3.5',
    indicator: 'h-2 w-2 ring-1.5',
  },
  [AvatarSize.MD]: {
    container: 'h-8 w-8 sm:h-9 sm:w-9',
    text: 'text-body-small sm:text-body',
    icon: 'h-4 w-4',
    indicator: 'h-2.5 w-2.5 ring-2',
  },
  [AvatarSize.LG]: {
    container: 'h-10 w-10 sm:h-12 sm:w-12',
    text: 'text-body sm:text-subheading',
    icon: 'h-5 w-5',
    indicator: 'h-3 w-3 ring-2',
  },
  [AvatarSize.XL]: {
    container: 'h-14 w-14 sm:h-16 sm:w-16',
    text: 'text-heading sm:text-display',
    icon: 'h-7 w-7',
    indicator: 'h-3.5 w-3.5 ring-2',
  },
};

/**
 * User profile identity element supporting image fallbacks,
 * 2-character initials extraction, anonymous badges, and live presence dots.
 */
export function Avatar({
  name = 'Anonymous',
  src,
  color,
  size = AvatarSize.MD,
  isAnonymous = false,
  isOnline,
  className,
  title,
}: AvatarProps): React.ReactElement {
  const { container, text, icon, indicator } = sizeClasses[size];

  // Helper to extract clean initials (up to 2 characters)
  const getInitials = (str: string) => {
    const parts = str.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return str.slice(0, 2).toUpperCase();
  };

  const avatarColorClasses: Record<AvatarColor, string> = {
    [AvatarColor.VIOLET]: 'bg-accent-fill',
    [AvatarColor.INDIGO]: 'bg-indigo-600',
    [AvatarColor.AMBER]: 'bg-warning-fill',
    [AvatarColor.EMERALD]: 'bg-success-fill',
    [AvatarColor.ROSE]: 'bg-danger-fill',
    [AvatarColor.ZINC]: 'bg-surface-tertiary',
    [AvatarColor.CYAN]: 'bg-cyan-600',
    [AvatarColor.FUCHSIA]: 'bg-fuchsia-600',
    [AvatarColor.BLUE]: 'bg-blue-600',
    [AvatarColor.ORANGE]: 'bg-orange-600',
  };

  const activeColorKey = color || (isAnonymous ? AvatarColor.INDIGO : AvatarColor.VIOLET);
  const resolvedColor = avatarColorClasses[activeColorKey] || 'bg-accent-fill';

  return (
    <div
      className={cn('relative inline-flex shrink-0 select-none', className)}
      title={title || name}
    >
      <div
        className={cn(
          container,
          'rounded-full overflow-hidden flex items-center justify-center font-bold text-white shadow-sm ring-1 ring-app-surface',
          resolvedColor
        )}
      >
        {src ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : isAnonymous ? (
          <Shield className={cn(icon, 'text-white')} />
        ) : name ? (
          <span className={text}>{getInitials(name)}</span>
        ) : (
          <User className={cn(icon, 'text-white')} />
        )}
      </div>

      {isOnline !== undefined && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-surface-secondary',
            indicator,
            isOnline ? 'bg-success-fill' : 'bg-content-muted'
          )}
        />
      )}
    </div>
  );
}
