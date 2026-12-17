import React from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import type { ToastItem } from '../types/platform';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#6F0B0E] dark:text-[#F49090] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#6F0B0E] dark:text-[#E5C9A8] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={t.id}
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-[#B5AA92] dark:border-[#4A3635] bg-[#F5F1E8]/95 dark:bg-[#241B1B]/95 backdrop-blur-md px-4 py-3 shadow-lg"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#1A1312] dark:text-[#F2EAD9]">{t.title}</p>
              {t.description ? (
                <p className="text-xs text-[#594E45] dark:text-[#BEB29D] mt-0.5">{t.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(t.id)}
              className="text-[#695D53] hover:text-[#1A1312] dark:hover:text-white p-1 rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
