import React from 'react';
import { CardVariant, CardVariantEnum } from '../../types';

export { CardVariantEnum };
export type { CardVariant };

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = CardVariantEnum.DEFAULT,
  className = '',
  ...props
}) => {
  const variantStyles: Record<CardVariantEnum, string> = {
    [CardVariantEnum.DEFAULT]: 'border border-zinc-800/90 bg-zinc-900/60 shadow-lg',
    [CardVariantEnum.ELEVATED]: 'border border-zinc-800 bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 shadow-xl shadow-black/40',
    [CardVariantEnum.GLASS]: 'border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md shadow-2xl',
    [CardVariantEnum.INTERACTIVE]: 'border border-zinc-800/90 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all duration-200 cursor-pointer',
  };

  return (
    <div
      className={`rounded-2xl text-zinc-100 ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 pb-3 flex flex-col gap-1.5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <h3 className={`text-sm sm:text-base font-bold text-white tracking-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <p className={`text-xs text-zinc-400 leading-relaxed ${className}`} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 pt-0 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2 ${className}`} {...props}>
    {children}
  </div>
);

