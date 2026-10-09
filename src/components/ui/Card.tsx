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
    [CardVariant.DEFAULT]: 'border border-zinc-800/90 bg-zinc-900/60 shadow-lg',
    [CardVariant.ELEVATED]: 'border border-zinc-800 bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 shadow-xl shadow-black/40',
    [CardVariant.GLASS]: 'border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md shadow-2xl',
    [CardVariant.INTERACTIVE]: 'border border-zinc-800/90 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all duration-200 cursor-pointer',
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

export function CardHeader({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div className={`p-4 sm:p-5 pb-3 flex flex-col gap-1.5 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>): React.ReactElement {
  return (
    <h3 className={`text-sm sm:text-base font-bold text-white tracking-tight ${className}`} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>): React.ReactElement {
  return (
    <p className={`text-xs text-zinc-400 leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div className={`p-4 sm:p-5 pt-0 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  children,
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div className={`p-4 sm:p-5 pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2 ${className}`} {...props}>
      {children}
    </div>
  );
}

