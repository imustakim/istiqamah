import React, { useEffect, useRef, useState } from 'react';
import {
  Moon, Sun, Volume2, VolumeX, Plus, Download, Upload, RotateCcw,
  MoreHorizontal, Compass, Smartphone, FileSpreadsheet, Keyboard, BookOpen
} from 'lucide-react';
import { AppState } from '../types';

interface HeaderProps {
  activeView: AppState['activeView'];
  onViewChange: (view: AppState['activeView']) => void;
  onOpenNewHabitModal: () => void;
  onOpenPrayerSettings: () => void;
  onOpenTour: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExport: () => void;
  onExportCSV: () => void;
  onImport: () => void;
  onReset: () => void;
  showInstallOption: boolean;
  onOpenInstall: () => void;
  onOpenShortcuts: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: AppState['activeView'];
  label: string;
}> = [
  { id: 'today', label: 'Today' },
  { id: 'matrix', label: 'Journal' },
  { id: 'salah', label: 'Salah' },
  { id: 'analytics', label: 'Reflection' }
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onViewChange,
  onOpenNewHabitModal,
  onOpenPrayerSettings,
  onOpenTour,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  onExport,
  onExportCSV,
  onImport,
  onReset,
  showInstallOption,
  onOpenInstall,
  onOpenShortcuts
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-canvas/92 backdrop-blur-md border-b border-rule pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Minimal Typographic Wordmark */}
        <button
          type="button"
          onClick={() => onViewChange('today')}
          className="flex items-baseline gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <span className="text-[15px] font-medium tracking-tight text-ink">
            Istiqāmah
          </span>
          <span className="font-arabic text-sm text-ink-muted leading-none">
            استقامة
          </span>
        </button>

        {/* Desktop Primary Tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 h-full"
        >
          {NAV_ITEMS.map(({ id, label }) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onViewChange(id)}
                className={`relative h-full px-3.5 inline-flex items-center text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  isActive ? 'text-ink' : 'text-ink-faint hover:text-ink-muted'
                }`}
              >
                <span>{label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-[2px] bg-accent rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
            title={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-accent" />
            ) : (
              <VolumeX className="w-4 h-4 text-ink-faint" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Overflow Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-label="Settings and backup options"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title="Settings & Backup"
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-10 z-50 w-56 max-h-[calc(100dvh-4.5rem)] overflow-y-auto rounded-xl bg-surface border border-rule shadow-modal py-1.5 text-xs animate-view-enter"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenPrayerSettings();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Compass className="w-3.5 h-3.5 text-accent" />
                  <span>Offline Prayer Times</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenTour();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-accent" />
                  <span>Quick Tour</span>
                </button>
                {showInstallOption && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenInstall();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-accent" />
                    <span>Install App</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenShortcuts();
                  }}
                  className="hidden md:flex w-full px-3.5 py-2 text-left items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Keyboard className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Keyboard Shortcuts</span>
                </button>
                <div className="my-1 border-t border-rule" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExport();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Export Backup (JSON)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportCSV();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Export Journal (CSV)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onImport();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Import Backup (JSON)</span>
                </button>
                <div className="my-1 border-t border-rule" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReset();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-missed hover:bg-missed-soft transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear &amp; Start Fresh</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenNewHabitModal}
            aria-label="New habit"
            className="ml-1 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-ink hover:opacity-90 text-canvas text-xs font-medium transition-all active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.25]" />
            <span className="hidden sm:inline">New habit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
