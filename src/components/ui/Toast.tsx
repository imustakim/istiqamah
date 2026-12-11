import React, { useEffect } from 'react';
import { Check, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3600);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 sm:left-auto right-4 sm:right-6 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 z-50 max-w-sm bg-surface text-ink border border-rule-strong rounded-lg shadow-modal px-3.5 py-2.5 flex items-center gap-2.5 animate-view-enter"
    >
      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
          isError ? 'bg-missed-soft text-missed' : 'bg-accent-soft text-accent'
        }`}
      >
        {isError ? <AlertCircle className="w-3 h-3" /> : <Check className="w-3 h-3" />}
      </span>
      <p className="text-xs font-medium text-ink leading-snug flex-1">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded text-ink-faint hover:text-ink transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
