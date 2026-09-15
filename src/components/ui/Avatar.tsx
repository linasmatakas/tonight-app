import React from 'react';
import { User, Shield } from 'lucide-react';
import { AvatarSize, AvatarSizeEnum } from '../../types';

export { AvatarSizeEnum };
export type { AvatarSize };

export interface AvatarProps {
  name?: string;
  src?: string;
  color?: string;
  size?: AvatarSize;
  isAnonymous?: boolean;
  isOnline?: boolean;
  className?: string;
  title?: string;
}

const sizeClasses: Record<AvatarSizeEnum, { container: string; text: string; icon: string; indicator: string }> = {
  [AvatarSizeEnum.XS]: {
    container: 'h-5 w-5',
    text: 'text-[9px]',
    icon: 'h-3 w-3',
    indicator: 'h-1.5 w-1.5 ring-1',
  },
  [AvatarSizeEnum.SM]: {
    container: 'h-6 w-6 sm:h-7 sm:w-7',
    text: 'text-[10px] sm:text-[11px]',
    icon: 'h-3.5 w-3.5',
    indicator: 'h-2 w-2 ring-1.5',
  },
  [AvatarSizeEnum.MD]: {
    container: 'h-8 w-8 sm:h-9 sm:w-9',
    text: 'text-xs sm:text-sm',
    icon: 'h-4 w-4',
    indicator: 'h-2.5 w-2.5 ring-2',
  },
  [AvatarSizeEnum.LG]: {
    container: 'h-10 w-10 sm:h-12 sm:w-12',
    text: 'text-sm sm:text-base',
    icon: 'h-5 w-5',
    indicator: 'h-3 w-3 ring-2',
  },
  [AvatarSizeEnum.XL]: {
    container: 'h-14 w-14 sm:h-16 sm:w-16',
    text: 'text-lg sm:text-xl',
    icon: 'h-7 w-7',
    indicator: 'h-3.5 w-3.5 ring-2',
  },
};

export const Avatar: React.FC<AvatarProps> = ({
  name = 'Anonymous',
  src,
  color,
  size = AvatarSizeEnum.MD,
  isAnonymous = false,
  isOnline,
  className = '',
  title,
}) => {
  const { container, text, icon, indicator } = sizeClasses[size as AvatarSizeEnum] || sizeClasses[AvatarSizeEnum.MD];

  // Helper to extract clean initials (up to 2 characters)
  const getInitials = (str: string) => {
    const parts = str.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return str.slice(0, 2).toUpperCase();
  };

  const resolvedColor = color || (isAnonymous ? 'bg-indigo-600' : 'bg-violet-600');

  return (
    <div
      className={`relative inline-flex shrink-0 select-none ${className}`}
      title={title || name}
    >
      <div
        className={`${container} rounded-full overflow-hidden flex items-center justify-center font-bold text-white shadow-sm ring-1 ring-white/10 ${resolvedColor}`}
      >
        {src ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : isAnonymous ? (
          <Shield className={`${icon} text-white/90`} />
        ) : name ? (
          <span className={text}>{getInitials(name)}</span>
        ) : (
          <User className={`${icon} text-white/90`} />
        )}
      </div>

      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 rounded-full ring-zinc-950 ${indicator} ${
            isOnline ? 'bg-emerald-500' : 'bg-zinc-500'
          }`}
        />
      )}
    </div>
  );
};

export interface AvatarGroupProps {
  children: React.ReactNode;
  max?: number;
  size?: AvatarSize;
  className?: string;
  totalCount?: number;
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  children,
  max = 4,
  size = AvatarSizeEnum.SM,
  className = '',
  totalCount,
}) => {
  const childArray = React.Children.toArray(children);
  const visibleAvatars = childArray.slice(0, max);
  const remainingCount = totalCount !== undefined ? Math.max(0, totalCount - max) : Math.max(0, childArray.length - max);

  const { container, text } = sizeClasses[size as AvatarSizeEnum] || sizeClasses[AvatarSizeEnum.SM];

  return (
    <div className={`flex items-center -space-x-1.5 sm:-space-x-2 overflow-hidden py-0.5 ${className}`}>
      {visibleAvatars.map((child, idx) => (
        <div key={idx} className="transition-transform hover:z-10 hover:scale-110">
          {child}
        </div>
      ))}
      {remainingCount > 0 && (
        <div
          className={`${container} rounded-full bg-zinc-800 text-zinc-300 font-bold ${text} flex items-center justify-center ring-2 ring-zinc-950 shadow-sm shrink-0`}
          title={`${remainingCount} more members`}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
};
