import React from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { Dialog } from './ui/Dialog';

interface InstallAppDialogProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptInstall: boolean;
  isIOS: boolean;
  onTriggerInstall: () => void;
}

export const InstallAppDialog: React.FC<InstallAppDialogProps> = ({
  isOpen,
  onClose,
  canPromptInstall,
  isIOS,
  onTriggerInstall
}) => {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} labelledBy="install-app-title" maxWidthClass="max-w-md">
      <div className="px-5 py-4 border-b border-rule flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-4 h-4 text-accent" />
          <h2 id="install-app-title" className="text-sm font-medium text-ink tracking-tight">
            Install Istiqāmah
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install instructions"
          className="p-1.5 rounded-lg text-ink-faint hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 text-xs leading-relaxed">
        <p className="text-ink-muted">
          Installing keeps Istiqāmah available offline and protects your local-only journal from
          mobile browser tab cleanup.
        </p>

        {canPromptInstall ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={onTriggerInstall}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install Istiqāmah</span>
            </button>
          </div>
        ) : isIOS ? (
          <ol className="space-y-3 border-t border-rule pt-4 text-ink">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-md bg-surface-subtle border border-rule flex items-center justify-center shrink-0 text-accent">
                <Share className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className="font-medium">1. Open the Share menu</p>
                <p className="text-ink-muted mt-0.5">
                  Tap the Share button in Safari&apos;s toolbar at the bottom or top of your screen.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-md bg-surface-subtle border border-rule flex items-center justify-center shrink-0 text-accent">
                <PlusSquare className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className="font-medium">2. Add to Home Screen</p>
                <p className="text-ink-muted mt-0.5">
                  Scroll and choose <span className="text-ink font-medium">Add to Home Screen</span>,
                  then tap <span className="text-ink font-medium">Add</span>.
                </p>
              </div>
            </li>
          </ol>
        ) : (
          <div className="border-t border-rule pt-4 text-ink-muted">
            Open your browser menu and choose{' '}
            <span className="text-ink font-medium">Install App</span> or{' '}
            <span className="text-ink font-medium">Add to Home Screen</span>.
          </div>
        )}

        <div className="border-t border-rule pt-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </Dialog>
  );
};
