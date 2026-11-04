import React from 'react';
import { CardVariant } from '#shared/types';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
  variant?: CardVariant;
}

export function Card({
  children,
  variant = CardVariant.DEFAULT,
  className = '',
  ...props
}: CardProps): React.ReactElement {
  const variantStyles: Record<CardVariant, string> = {
    [CardVariant.DEFAULT]: 'border border-zinc-800/80 bg-zinc-900/60 shadow-lg backdrop-blur-sm',
    [CardVariant.ELEVATED]: 'border border-violet-500/20 bg-zinc-900/80 shadow-xl shadow-black/40 backdrop-blur-sm',
    [CardVariant.GLASS]: 'border border-zinc-800/60 bg-zinc-950/70 shadow-lg backdrop-blur-md',
    [CardVariant.INTERACTIVE]: 'border border-zinc-800/80 bg-zinc-900/60 shadow-md backdrop-blur-sm hover:border-violet-500/50 hover:bg-zinc-900/90 hover:shadow-xl transition-all duration-micro ease-decelerate cursor-pointer',
  };

  return (
    <div
      className={`rounded-2xl text-zinc-100 ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

