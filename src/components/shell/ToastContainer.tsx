import React from 'react';
import { AnimatePresence } from 'motion/react';
import { useToast } from '../../hooks';
import { Toast } from '../ui';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();
  const actionDismissToast = dismissToast;

  if (toasts.length === 0) {
    return undefined;
  }

  return (
    <aside
      aria-label="In-app notifications"
      className="fixed bottom-6 sm:bottom-5 z-50 flex flex-col gap-2.5 max-w-sm sm:max-w-md w-[calc(100vw-2rem)] sm:w-96 pointer-events-none pb-[env(safe-area-inset-bottom,0px)]"
      style={{
        right: 'calc(var(--toast-offset-right) + var(--scrollbar-compensation))',
      }}
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={actionDismissToast} />
        ))}
      </AnimatePresence>
    </aside>
  );
};
