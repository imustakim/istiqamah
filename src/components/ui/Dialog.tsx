import React, { useEffect, useId, useRef } from 'react';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

interface StackEntry {
  id: string;
  close: () => void;
}

const openDialogStack: StackEntry[] = [];
let savedBodyOverflow: string | null = null;

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const selector = [
    'a[href]',
    'button:not(:disabled)',
    'input:not(:disabled)',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
  );
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  labelledBy,
  maxWidthClass = 'max-w-lg',
  children
}) => {
  const stackId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (openDialogStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openDialogStack.push({ id: stackId, close: () => onCloseRef.current() });

    panelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      const top = openDialogStack[openDialogStack.length - 1];
      if (!top || top.id !== stackId) return;

      if (e.key === 'Escape') {
        e.stopPropagation();
        top.close();
        return;
      }

      if (e.key === 'Tab') {
        const panel = panelRef.current;
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          e.preventDefault();
          panel?.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || active === panel || !panel?.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panel?.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const idx = openDialogStack.findIndex(entry => entry.id === stackId);
      if (idx !== -1) {
        openDialogStack.splice(idx, 1);
      }
      if (openDialogStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
      }
      previouslyFocused?.focus?.();
    };
  }, [isOpen, stackId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-ink/40 dark:bg-black/65 backdrop-blur-[3px]"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative w-full ${maxWidthClass} bg-surface text-ink rounded-t-2xl sm:rounded-xl border border-rule shadow-modal overflow-hidden max-h-[90dvh] pb-[env(safe-area-inset-bottom)] sm:pb-0 flex flex-col focus:outline-none animate-view-enter`}
      >
        {children}
      </div>
    </div>
  );
};
