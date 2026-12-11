import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { Dialog } from './ui/Dialog';

interface ShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_ITEMS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: '1', label: 'Go to Today' },
  { keys: '2', label: 'Go to Journal' },
  { keys: '3', label: 'Go to Salah' },
  { keys: '4', label: 'Go to Reflection' },
  { keys: 'N', label: 'New habit' },
  { keys: 'D', label: 'Toggle light / dark theme' },
  { keys: '?', label: 'Keyboard shortcuts' },
  { keys: 'Esc', label: 'Close open dialog' }
];

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ isOpen, onClose }) => {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} labelledBy="shortcuts-dialog-title" maxWidthClass="max-w-sm">
      <div className="px-5 py-4 border-b border-rule flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Keyboard className="w-4 h-4 text-accent" />
          <h2 id="shortcuts-dialog-title" className="text-sm font-medium text-ink tracking-tight">
            Keyboard Shortcuts
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close keyboard shortcuts"
          className="p-1.5 rounded-lg text-ink-faint hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5">
        <dl className="divide-y divide-rule text-xs">
          {SHORTCUT_ITEMS.map(item => (
            <div key={item.keys} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
              <dt className="text-ink-muted">{item.label}</dt>
              <dd>
                <kbd className="inline-flex items-center justify-center min-w-[1.6rem] px-1.5 py-0.5 rounded border border-rule-strong bg-surface-subtle font-mono text-[11px] font-medium text-ink">
                  {item.keys}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Dialog>
  );
};
