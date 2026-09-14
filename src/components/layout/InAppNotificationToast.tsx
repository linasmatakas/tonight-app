import React from 'react';
import { useModal } from '../../context/ModalContext';
import { Sparkles } from 'lucide-react';

export const InAppNotificationToast: React.FC = () => {
  const { notificationToast } = useModal();

  if (!notificationToast) {return null;}

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-violet-500/40 bg-zinc-950/95 p-4 text-zinc-100 shadow-2xl shadow-violet-950/60 backdrop-blur-md animate-in fade-in slide-in-from-bottom-5 duration-200"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400">
        <Sparkles className="h-4 w-4 text-amber-400" />
      </div>
      <div className="flex-1">
        <h4 className="text-xs font-bold text-white">{notificationToast.message}</h4>
        {notificationToast.subtext && (
          <p className="mt-0.5 text-[11px] text-zinc-400">{notificationToast.subtext}</p>
        )}
      </div>
    </div>
  );
};
