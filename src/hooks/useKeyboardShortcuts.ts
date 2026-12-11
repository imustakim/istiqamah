import { useEffect } from 'react';
import { AppState } from '../types';

interface UseKeyboardShortcutsOptions {
  enabled: boolean;
  onViewChange: (view: AppState['activeView']) => void;
  onNewHabit: () => void;
  onToggleTheme: () => void;
  onToggleHelp: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

export function useKeyboardShortcuts({
  enabled,
  onViewChange,
  onNewHabit,
  onToggleTheme,
  onToggleHelp
}: UseKeyboardShortcutsOptions): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!enabled) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (isEditableTarget(e.target)) return;

      switch (e.key) {
        case '1':
          e.preventDefault();
          onViewChange('today');
          break;
        case '2':
          e.preventDefault();
          onViewChange('matrix');
          break;
        case '3':
          e.preventDefault();
          onViewChange('salah');
          break;
        case '4':
          e.preventDefault();
          onViewChange('analytics');
          break;
        case 'n':
        case 'N':
          e.preventDefault();
          onNewHabit();
          break;
        case 'd':
        case 'D':
          e.preventDefault();
          onToggleTheme();
          break;
        case '?':
          e.preventDefault();
          onToggleHelp();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onNewHabit, onToggleHelp, onToggleTheme, onViewChange]);
}
