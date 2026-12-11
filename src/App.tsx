import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Habit, HabitCategory, ObligatoryPrayerKey } from './types';
import {
  exportDataAsCSV,
  exportDataAsJSON,
  needsBackupReminder,
  validateBackupPayload
} from './utils/storage';
import { createEmptySalahLog } from './utils/salahUtils';
import { playCheckSound } from './utils/sound';
import {
  BeforeInstallPromptEvent,
  detectInstallPlatform,
  dismissInstallBanner,
  isBackupReminderSnoozed,
  isInstallBannerDismissed,
  requestPersistentStorage,
  snoozeBackupReminder
} from './utils/pwa';
import { useTrackerState } from './state/useTrackerState';
import { usePwaUpdate } from './hooks/usePwaUpdate';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { MonthlyMatrix } from './components/MonthlyMatrix';
import { DailySpeedLog } from './components/DailySpeedLog';
import { SalahDashboard } from './components/SalahDashboard';
import { AnalyticsView } from './components/AnalyticsView';
import { SalahModal } from './components/SalahModal';
import { HabitModal } from './components/HabitModal';
import { PrayerSettingsModal } from './components/PrayerSettingsModal';
import { OnboardingTour } from './components/OnboardingTour';
import { InstallAppDialog } from './components/InstallAppDialog';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { Toast, ToastMessage } from './components/ui/Toast';

export function App() {
  const {
    state,
    storageWarning,
    dismissStorageWarning,
    toggleTheme,
    toggleSound,
    setMonth,
    setView,
    setFilter,
    toggleHabitDay,
    updateSalahLog,
    markAllDoneForDate,
    updateQazaBank,
    addQazaToBank,
    saveHabit,
    deleteHabit,
    setHabitArchived,
    reorderHabit,
    saveReflection,
    startPause,
    endPause,
    deletePause,
    setPrayerSettings,
    setFastingLog,
    adjustQazaFasts,
    recordExport,
    completeOnboarding,
    addHabitsBatch,
    restoreBackup,
    startFreshWithHabits,
    resetDemoData
  } = useTrackerState();

  const { needRefresh, applyUpdate, dismissUpdate } = usePwaUpdate();

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [salahModalDateKey, setSalahModalDateKey] = useState<string | null>(null);
  const [isPrayerSettingsOpen, setIsPrayerSettingsOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isInstallDialogOpen, setIsInstallDialogOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installPlatform, setInstallPlatform] = useState<'standalone' | 'ios-safari' | 'other'>(() =>
    detectInstallPlatform()
  );
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() =>
    isInstallBannerDismissed()
  );
  const [backupSnoozed, setBackupSnoozed] = useState(() => isBackupReminderSnoozed());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    void requestPersistentStorage();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setInstallPlatform('standalone');
      setIsInstallDialogOpen(false);
      showToast('Istiqāmah installed on your device.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [showToast]);

  const anyBlockingModalOpen =
    isHabitModalOpen ||
    Boolean(salahModalDateKey) ||
    isPrayerSettingsOpen ||
    isResetConfirmOpen ||
    isInstallDialogOpen ||
    isTourOpen;

  const openNewHabitModal = useCallback(() => {
    setEditingHabit(null);
    setIsHabitModalOpen(true);
  }, []);

  const toggleShortcutsDialog = useCallback(() => {
    setIsShortcutsOpen(prev => !prev);
  }, []);

  useKeyboardShortcuts({
    enabled: !anyBlockingModalOpen,
    onViewChange: view => {
      if (!isShortcutsOpen) setView(view);
    },
    onNewHabit: () => {
      if (!isShortcutsOpen) openNewHabitModal();
    },
    onToggleTheme: () => {
      if (!isShortcutsOpen) toggleTheme();
    },
    onToggleHelp: toggleShortcutsDialog
  });

  const handleSaveHabit = (savedHabit: Habit) => {
    saveHabit(savedHabit);
    if (!state.onboardingCompleted) {
      completeOnboarding();
    }
    setEditingHabit(null);
  };

  const handleQuickAddHabit = (habit: Habit) => {
    saveHabit(habit);
    if (!state.onboardingCompleted) {
      completeOnboarding();
    }
    playCheckSound(state.soundEnabled);
    showToast(`Added "${habit.name}" to Today.`);
  };

  const handleFinishTour = (selectedHabits: Habit[], openCreateCustomAfter: boolean = false) => {
    if (selectedHabits.length > 0) {
      addHabitsBatch(selectedHabits);
      showToast(
        `Added ${selectedHabits.length} ${
          selectedHabits.length === 1 ? 'habit' : 'habits'
        } to your journal.`
      );
    }
    completeOnboarding();
    setIsTourOpen(false);
    if (openCreateCustomAfter) {
      openNewHabitModal();
    }
  };

  const handleClearSampleData = (
    selectedHabits: Habit[] = [],
    openCreateCustomAfter: boolean = false
  ) => {
    startFreshWithHabits(selectedHabits);
    setIsTourOpen(false);
    if (selectedHabits.length > 0) {
      showToast(
        `Sample data cleared. Starting fresh with Daily Salah and ${selectedHabits.length} ${
          selectedHabits.length === 1 ? 'habit' : 'habits'
        }.`
      );
    } else {
      showToast('Sample data cleared. Starting fresh with Daily Salah.');
    }
    if (openCreateCustomAfter) {
      openNewHabitModal();
    }
  };

  const handleDismissWelcome = () => {
    completeOnboarding();
  };

  const handleAddQazaToBank = (prayer: ObligatoryPrayerKey, dateKey: string) => {
    addQazaToBank(prayer, dateKey);
    const label = prayer.charAt(0).toUpperCase() + prayer.slice(1);
    showToast(`Added 1 ${label} to Make-Up Prayers (Qaza).`);
  };

  const handleArchiveHabit = (habitId: string, archived: boolean) => {
    const habit = state.habits.find(h => h.id === habitId);
    setHabitArchived(habitId, archived);
    if (habit) {
      showToast(
        archived
          ? `"${habit.name}" archived. History preserved.`
          : `"${habit.name}" restored to your active habits.`
      );
    }
  };

  const triggerFileDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    // Defer revocation so Safari/WebKit finishes reading the object URL
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExport = () => {
    const dataStr = exportDataAsJSON(state);
    const dateStamp = new Date().toISOString().split('T')[0];
    triggerFileDownload(dataStr, `istiqamah-habit-backup-${dateStamp}.json`, 'application/json');
    recordExport();
    showToast('Backup exported as JSON.');
  };

  const handleExportCSV = () => {
    const csvStr = exportDataAsCSV(state);
    const dateStamp = new Date().toISOString().split('T')[0];
    triggerFileDownload(csvStr, `istiqamah-journal-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
    showToast('Journal exported as CSV.');
  };

  const handleTriggerInstall = async () => {
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          setIsInstallDialogOpen(false);
        }
        return;
      } catch {
        setDeferredInstallPrompt(null);
      }
    }
    setIsInstallDialogOpen(true);
  };

  const handleDismissInstallBanner = () => {
    dismissInstallBanner();
    setInstallBannerDismissed(true);
  };

  const handleSnoozeBackup = () => {
    snoozeBackupReminder(7);
    setBackupSnoozed(true);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BACKUP_BYTES) {
      showToast('Backup file is too large (max 5 MB).', 'error');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const json: unknown = JSON.parse(event.target?.result as string);
        if (validateBackupPayload(json)) {
          restoreBackup(json);
          showToast('Backup restored successfully.');
        } else {
          showToast('Invalid backup format. Choose an Istiqāmah JSON file.', 'error');
        }
      } catch {
        showToast('Could not parse the selected JSON file.', 'error');
      }
    };
    reader.onerror = () => {
      showToast('Could not read the selected file.', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmReset = () => {
    resetDemoData();
    showToast('Journal cleared. Starting fresh with Daily Salah.');
  };

  const activeHabits = state.habits.filter(h => !h.archived);
  const archivedHabits = state.habits.filter(h => h.archived);
  const pausePeriods = state.pausePeriods || [];
  const reflections = state.reflections || {};

  const categories: HabitCategory[] = Array.from(
    new Set(activeHabits.map(h => h.category))
  );

  const effectiveFilter =
    state.filterCategory === 'all' || categories.includes(state.filterCategory as HabitCategory)
      ? state.filterCategory
      : 'all';

  const filteredHabits =
    effectiveFilter === 'all'
      ? activeHabits
      : activeHabits.filter(h => h.category === effectiveFilter);

  const visibleHabitIds = filteredHabits.map(h => h.id);

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink transition-colors flex flex-col font-sans">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />

      <Header
        activeView={state.activeView}
        onViewChange={setView}
        onOpenNewHabitModal={openNewHabitModal}
        onOpenPrayerSettings={() => setIsPrayerSettingsOpen(true)}
        onOpenTour={() => setIsTourOpen(true)}
        soundEnabled={state.soundEnabled}
        onToggleSound={toggleSound}
        theme={state.theme}
        onToggleTheme={toggleTheme}
        onExport={handleExport}
        onExportCSV={handleExportCSV}
        onImport={handleImportClick}
        onReset={() => setIsResetConfirmOpen(true)}
        showInstallOption={installPlatform !== 'standalone'}
        onOpenInstall={() => setIsInstallDialogOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-12">
        {needRefresh && (
          <div
            role="status"
            className="mb-5 pb-3 border-b border-rule flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <span className="text-ink-muted">
              A newer version of Istiqāmah is ready.
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={applyUpdate}
                className="font-medium text-accent hover:underline"
              >
                Reload
              </button>
              <button
                type="button"
                onClick={dismissUpdate}
                className="text-ink-faint hover:text-ink transition-colors"
              >
                Later
              </button>
            </div>
          </div>
        )}

        {installPlatform !== 'standalone' &&
          !installBannerDismissed &&
          (deferredInstallPrompt !== null || installPlatform === 'ios-safari') && (
            <div
              role="region"
              aria-label="Install app"
              className="md:hidden mb-5 pb-3 border-b border-rule flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-ink-muted leading-snug">
                Install Istiqāmah on your Home Screen for offline access
              </span>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleTriggerInstall()}
                  className="font-medium text-accent hover:underline"
                >
                  Install
                </button>
                <button
                  type="button"
                  onClick={handleDismissInstallBanner}
                  aria-label="Dismiss install banner"
                  className="px-1 text-ink-faint hover:text-ink transition-colors"
                >
                  ×
                </button>
              </div>
            </div>
          )}

        {needsBackupReminder(state) && !backupSnoozed && (
          <div
            role="status"
            className="mb-5 pb-3 border-b border-rule flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <span className="text-ink-muted">
              Your journal stays only on this device. Export a JSON backup to keep a copy safe.
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleExport}
                className="font-medium text-accent hover:underline"
              >
                Export JSON
              </button>
              <button
                type="button"
                onClick={handleSnoozeBackup}
                className="text-ink-faint hover:text-ink transition-colors"
              >
                Remind later
              </button>
            </div>
          </div>
        )}

        {storageWarning && (
          <div
            role="alert"
            className="mb-6 px-4 py-3 rounded-lg bg-missed-soft border border-missed/30 text-missed text-xs flex items-center justify-between gap-3"
          >
            <span>
              Could not save changes to browser storage (quota exceeded or blocked). Export a JSON backup to preserve your journal.
            </span>
            <button
              type="button"
              onClick={dismissStorageWarning}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div key={state.activeView} className="animate-view-enter">
          {state.activeView === 'today' && (
            <DailySpeedLog
              habits={filteredHabits}
              habitLogs={state.habitLogs}
              salahLogs={state.salahLogs}
              reflections={reflections}
              pausePeriods={pausePeriods}
              prayerSettings={state.prayerSettings}
              categories={categories}
              totalHabitsCount={activeHabits.length}
              filterCategory={effectiveFilter}
              onFilterChange={setFilter}
              onToggleHabitDay={toggleHabitDay}
              onUpdateSalahLog={updateSalahLog}
              onMarkAllDone={markAllDoneForDate}
              onSaveReflection={saveReflection}
              onOpenSalahModal={dateKey => setSalahModalDateKey(dateKey)}
              onOpenSalahTab={() => setView('salah')}
              onOpenPrayerSettings={() => setIsPrayerSettingsOpen(true)}
              onSoundTrigger={() => playCheckSound(state.soundEnabled)}
              showWelcomeStrip={!state.onboardingCompleted}
              onStartTour={() => setIsTourOpen(true)}
              onClearSampleData={() => handleClearSampleData()}
              onDismissWelcome={handleDismissWelcome}
              onOpenNewHabitModal={openNewHabitModal}
              onQuickAddHabit={handleQuickAddHabit}
            />
          )}

          {state.activeView === 'matrix' && (
            <MonthlyMatrix
              habits={filteredHabits}
              archivedHabits={archivedHabits}
              habitLogs={state.habitLogs}
              salahLogs={state.salahLogs}
              pausePeriods={pausePeriods}
              selectedMonth={state.selectedMonth}
              selectedYear={state.selectedYear}
              onMonthChange={setMonth}
              categories={categories}
              totalHabitsCount={activeHabits.length}
              filterCategory={effectiveFilter}
              onFilterChange={setFilter}
              onToggleHabitDay={toggleHabitDay}
              onOpenSalahModal={dateKey => setSalahModalDateKey(dateKey)}
              onEditHabit={habit => {
                setEditingHabit(habit);
                setIsHabitModalOpen(true);
              }}
              onDeleteHabit={deleteHabit}
              onArchiveHabit={handleArchiveHabit}
              onReorderHabit={(habitId, direction) =>
                reorderHabit(habitId, direction, visibleHabitIds)
              }
              onOpenNewHabitModal={openNewHabitModal}
            />
          )}

          {state.activeView === 'salah' && (
            <SalahDashboard
              selectedMonth={state.selectedMonth}
              selectedYear={state.selectedYear}
              onMonthChange={setMonth}
              salahLogs={state.salahLogs}
              qazaBank={state.qazaBank}
              pausePeriods={pausePeriods}
              prayerSettings={state.prayerSettings}
              fastingLogs={state.fastingLogs || {}}
              qazaFastsDue={state.qazaFastsDue ?? 0}
              onUpdateSalahLog={updateSalahLog}
              onUpdateQazaBank={updateQazaBank}
              onAddQazaToBank={handleAddQazaToBank}
              onStartPause={(reason, protectSpiritual, startDate) => {
                startPause(reason, protectSpiritual, startDate);
                showToast('Pause Mode activated. Streaks are protected.');
              }}
              onEndPause={pauseId => {
                endPause(pauseId);
                showToast('Pause Mode ended. Welcome back.');
              }}
              onDeletePause={deletePause}
              onOpenPrayerSettings={() => setIsPrayerSettingsOpen(true)}
              onSetFastingLog={setFastingLog}
              onAdjustQazaFasts={adjustQazaFasts}
              onSoundTrigger={() => playCheckSound(state.soundEnabled)}
            />
          )}

          {state.activeView === 'analytics' && (
            <AnalyticsView
              habits={state.habits}
              habitLogs={state.habitLogs}
              salahLogs={state.salahLogs}
              qazaBank={state.qazaBank}
              pausePeriods={pausePeriods}
              selectedMonth={state.selectedMonth}
              selectedYear={state.selectedYear}
              onMonthChange={setMonth}
              onGoToToday={() => setView('today')}
            />
          )}
        </div>
      </main>

      <footer className="hidden md:block border-t border-rule py-5 text-center text-[11px] text-ink-faint">
        <p className="inline-flex items-center gap-2">
          <span className="text-ink-muted font-medium">Istiqāmah</span>
          <span className="font-arabic text-xs">استقامة</span>
          <span>·</span>
          <span>Local-first daily Salah &amp; habit companion</span>
        </p>
      </footer>

      <MobileNav activeView={state.activeView} onViewChange={setView} />

      {salahModalDateKey && (
        <SalahModal
          isOpen={Boolean(salahModalDateKey)}
          onClose={() => setSalahModalDateKey(null)}
          dateKey={salahModalDateKey}
          salahLog={state.salahLogs[salahModalDateKey] || createEmptySalahLog()}
          onUpdateSalah={updateSalahLog}
          onAddQazaToBank={handleAddQazaToBank}
        />
      )}

      {isHabitModalOpen && (
        <HabitModal
          key={editingHabit?.id ?? 'new'}
          isOpen={isHabitModalOpen}
          onClose={() => {
            setIsHabitModalOpen(false);
            setEditingHabit(null);
          }}
          onSaveHabit={handleSaveHabit}
          onDeleteHabit={deleteHabit}
          onArchiveHabit={handleArchiveHabit}
          initialHabit={editingHabit}
        />
      )}

      {isPrayerSettingsOpen && (
        <PrayerSettingsModal
          isOpen={isPrayerSettingsOpen}
          onClose={() => setIsPrayerSettingsOpen(false)}
          initialSettings={state.prayerSettings}
          onSave={settings => {
            setPrayerSettings(settings);
            showToast(
              settings
                ? `Offline prayer times saved for ${settings.locationLabel}.`
                : 'Prayer time location cleared.'
            );
          }}
        />
      )}

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        title="Clear data and start fresh?"
        description="This wipes sample or existing habits, Salah records, reflections, and Qaza counts, leaving only Daily Salah ready. Export a JSON backup first if you want to keep your history."
        confirmLabel="Clear & Start Fresh"
        tone="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setIsResetConfirmOpen(false)}
      />

      {isTourOpen && (
        <OnboardingTour
          isOpen={isTourOpen}
          existingHabitIds={new Set(state.habits.map(h => h.id))}
          isFirstTimeSampleMode={!state.onboardingCompleted}
          onClose={() => {
            completeOnboarding();
            setIsTourOpen(false);
          }}
          onFinish={handleFinishTour}
          onClearSampleData={handleClearSampleData}
          onOpenPrayerSettings={() => {
            setIsTourOpen(false);
            setIsPrayerSettingsOpen(true);
          }}
        />
      )}

      <InstallAppDialog
        isOpen={isInstallDialogOpen}
        onClose={() => setIsInstallDialogOpen(false)}
        canPromptInstall={deferredInstallPrompt !== null}
        isIOS={installPlatform === 'ios-safari'}
        onTriggerInstall={() => void handleTriggerInstall()}
      />

      <ShortcutsDialog
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
