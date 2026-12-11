import React, { useId } from 'react';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'accent';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel
}) => {
  const titleId = useId();

  return (
    <Dialog isOpen={isOpen} onClose={onCancel} labelledBy={titleId} maxWidthClass="max-w-md">
      <div className="p-6 space-y-2.5">
        <h3 id={titleId} className="text-base font-medium text-ink tracking-tight">
          {title}
        </h3>
        <p className="text-sm text-ink-muted leading-relaxed">
          {description}
        </p>
      </div>

      <div className="px-6 py-4 border-t border-rule flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 rounded-lg border border-rule bg-surface text-ink-muted hover:text-ink hover:border-rule-strong text-xs font-medium transition-colors active:scale-[0.98]"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onCancel();
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all active:scale-[0.98] ${
            tone === 'danger'
              ? 'bg-missed text-missed-ink hover:opacity-90'
              : 'bg-accent text-accent-ink hover:bg-accent-hover'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
};
