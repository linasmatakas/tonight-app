import React from 'react';
import { useModal } from '../../context/ModalContext';
import { Sparkles, AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ToastVariant } from '../../types';

export const InAppNotificationToast: React.FC = () => {
  const { notificationToast } = useModal();

  if (!notificationToast) {return null;}

  const variant = notificationToast.variant || 'info';

  const variantConfig: Record<
    ToastVariant,
    {
      containerBorder: string;
      shadow: string;
      iconBg: string;
      icon: React.ReactNode;
      role: 'alert' | 'status';
    }
  > = {
    error: {
      containerBorder: 'border-rose-500/40',
      shadow: 'shadow-rose-950/40',
      iconBg: 'bg-rose-500/20 text-rose-400',
      icon: <AlertCircle className="h-4 w-4 text-rose-400" />,
      role: 'alert',
    },
    warning: {
      containerBorder: 'border-amber-500/40',
      shadow: 'shadow-amber-950/40',
      iconBg: 'bg-amber-500/20 text-amber-400',
      icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
      role: 'alert',
    },
    success: {
      containerBorder: 'border-emerald-500/40',
      shadow: 'shadow-emerald-950/40',
      iconBg: 'bg-emerald-500/20 text-emerald-400',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
      role: 'status',
    },
    info: {
      containerBorder: 'border-violet-500/40',
      shadow: 'shadow-violet-950/60',
      iconBg: 'bg-violet-600/20 text-violet-400',
      icon: <Sparkles className="h-4 w-4 text-amber-400" />,
      role: 'status',
    },
  };

  const current = variantConfig[variant] || variantConfig.info;

  return (
    <div
      role={current.role}
      aria-live={current.role === 'alert' ? 'assertive' : 'polite'}
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border ${current.containerBorder} bg-zinc-950/95 p-4 text-zinc-100 shadow-2xl ${current.shadow} backdrop-blur-md animate-in fade-in slide-in-from-bottom-5 duration-200`}
    >
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${current.iconBg}`}>
        {current.icon}
      </div>
      <div className="flex-1 pr-1">
        <h4 className="text-xs font-bold text-white">{notificationToast.message}</h4>
        {notificationToast.subtext && (
          <p className="mt-0.5 text-[11px] text-zinc-300 leading-normal">{notificationToast.subtext}</p>
        )}
      </div>
    </div>
  );
};
