import { useEffect, useReducer, useState } from 'react';
import {
  DailyReflection,
  DailySalahLog,
  FastingType,
  Habit,
  HabitLogs,
  ObligatoryPrayerKey,
  PauseReason,
  PrayerSettings,
  QazaBank
} from '../types';
import {
  BackupPayload,
  createFreshAppState,
  loadAppState,
  saveAppState
} from '../utils/storage';
import { formatDateKey, getSalahDailyScore } from '../utils/dateUtils';
import { countCompletedPrayers } from '../utils/salahUtils';
import { playCelebrationSound, playCheckSound, playDeleteSound } from '../utils/sound';
import { fireMilestoneCelebration } from '../utils/confetti';
import { getNextHabitStatus, trackerReducer } from './trackerReducer';

export function useTrackerState() {
  const [state, dispatch] = useReducer(trackerReducer, undefined, loadAppState);
  const [storageWarning, setStorageWarning] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    let cancelled = false;
    const saved = saveAppState(state);
    if (!saved) {
      queueMicrotask(() => {
        if (!cancelled) setStorageWarning(true);
      });
    } else if (storageWarning) {
      queueMicrotask(() => {
        if (!cancelled) setStorageWarning(false);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [state, storageWarning]);

  // Sync theme class on <html> and browser <meta name="theme-color">
  useEffect(() => {
    const isDark = state.theme === 'dark';
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#111213' : '#f8f8f7');
    }
  }, [state.theme]);

  const toggleTheme = () => dispatch({ type: 'TOGGLE_THEME' });
  const toggleSound = () => dispatch({ type: 'TOGGLE_SOUND' });
  const setMonth = (month: number, year: number) =>
    dispatch({ type: 'SET_MONTH', month, year });
  const setView = (view: 'matrix' | 'today' | 'salah' | 'analytics') =>
    dispatch({ type: 'SET_VIEW', view });
  const setFilter = (category: string) =>
    dispatch({ type: 'SET_FILTER', category });

  const toggleHabitDay = (habitId: string, dateKey: string) => {
    const current = state.habitLogs[habitId]?.[dateKey] || 'none';
    const nextStatus = getNextHabitStatus(current);

    const activeHabits = state.habits.filter(h => !h.archived);
    const allDoneAfterToggle =
      nextStatus === 'done' &&
      activeHabits.every(h => {
        if (h.id === habitId) return true;
        if (h.isSalah) {
          return getSalahDailyScore(state.salahLogs, dateKey, state.pausePeriods).isPerfect;
        }
        return state.habitLogs[h.id]?.[dateKey] === 'done';
      });

    dispatch({ type: 'TOGGLE_HABIT_DAY', habitId, dateKey });

    if (nextStatus === 'done') {
      if (allDoneAfterToggle) {
        playCelebrationSound(state.soundEnabled);
        fireMilestoneCelebration();
      } else {
        playCheckSound(state.soundEnabled);
      }
    }
  };

  const updateSalahLog = (dateKey: string, log: DailySalahLog) => {
    const wasAllDone = countCompletedPrayers(state.salahLogs[dateKey]) === 5;
    const isAllDone = countCompletedPrayers(log) === 5;

    dispatch({ type: 'UPDATE_SALAH_LOG', dateKey, log });

    if (!wasAllDone && isAllDone) {
      playCelebrationSound(state.soundEnabled);
      fireMilestoneCelebration();
    }
  };

  const markAllDoneForDate = (dateKey: string, habitIds: string[]) => {
    const idSet = new Set(habitIds);
    const targetHabits = state.habits.filter(h => idSet.has(h.id));
    if (targetHabits.length === 0) return;

    const alreadyAllDone = targetHabits.every(h => {
      if (h.isSalah) {
        return getSalahDailyScore(state.salahLogs, dateKey, state.pausePeriods).isPerfect;
      }
      return state.habitLogs[h.id]?.[dateKey] === 'done';
    });

    dispatch({ type: 'MARK_ALL_DONE_FOR_DATE', dateKey, habitIds });

    if (!alreadyAllDone) {
      playCelebrationSound(state.soundEnabled);
      fireMilestoneCelebration();
    }
  };

  const updateQazaBank = (bank: QazaBank) =>
    dispatch({ type: 'UPDATE_QAZA_BANK', bank });

  const addQazaToBank = (
    prayer: ObligatoryPrayerKey,
    dateKey: string = formatDateKey(new Date())
  ) =>
    dispatch({
      type: 'ADD_QAZA_TO_BANK',
      prayer,
      dateKey
    });

  const saveHabit = (habit: Habit) => dispatch({ type: 'SAVE_HABIT', habit });

  const deleteHabit = (habitId: string) => {
    const target = state.habits.find(h => h.id === habitId);
    if (!target || target.isSalah) return;
    dispatch({ type: 'DELETE_HABIT', habitId });
    playDeleteSound(state.soundEnabled);
  };

  const setHabitArchived = (habitId: string, archived: boolean) => {
    const target = state.habits.find(h => h.id === habitId);
    if (!target || target.isSalah) return;
    dispatch({ type: 'ARCHIVE_HABIT', habitId, archived });
  };

  const reorderHabit = (
    habitId: string,
    direction: 'up' | 'down',
    visibleIds?: string[]
  ) => dispatch({ type: 'REORDER_HABIT', habitId, direction, visibleIds });

  const saveReflection = (dateKey: string, reflection: DailyReflection | null) =>
    dispatch({ type: 'SAVE_REFLECTION', dateKey, reflection });

  const startPause = (
    reason: PauseReason,
    protectSpiritualHabits: boolean,
    startDate: string = formatDateKey(new Date())
  ) =>
    dispatch({
      type: 'START_PAUSE',
      id: `pause-${Date.now()}`,
      startDate,
      reason,
      protectSpiritualHabits
    });

  const endPause = (pauseId: string, endDate: string = formatDateKey(new Date())) =>
    dispatch({ type: 'END_PAUSE', pauseId, endDate });

  const deletePause = (pauseId: string) =>
    dispatch({ type: 'DELETE_PAUSE', pauseId });

  const setPrayerSettings = (settings: PrayerSettings | undefined) =>
    dispatch({ type: 'SET_PRAYER_SETTINGS', settings });

  const setFastingLog = (dateKey: string, fastingType: FastingType | null) => {
    dispatch({ type: 'SET_FASTING_LOG', dateKey, fastingType });
    if (fastingType) {
      playCheckSound(state.soundEnabled);
    }
  };

  const adjustQazaFasts = (delta: number) => {
    dispatch({ type: 'ADJUST_QAZA_FASTS', delta });
    if (delta < 0) {
      playCheckSound(state.soundEnabled);
    }
  };

  const recordExport = (exportedAt: string = new Date().toISOString()) =>
    dispatch({ type: 'RECORD_EXPORT', exportedAt });

  const completeOnboarding = () => dispatch({ type: 'COMPLETE_ONBOARDING' });

  const addHabitsBatch = (habits: Habit[]) =>
    dispatch({ type: 'ADD_HABITS_BATCH', habits });

  const restoreBackup = (payload: BackupPayload) =>
    dispatch({ type: 'RESTORE_BACKUP', payload });

  const startFreshWithHabits = (selectedHabits: Habit[] = []) => {
    const today = new Date();
    const fresh = createFreshAppState(today);
    const seenIds = new Set(fresh.habits.map(h => h.id));
    const extraHabits: Habit[] = [];
    const habitLogs: HabitLogs = { ...fresh.habitLogs };

    for (const habit of selectedHabits) {
      if (habit.isSalah || seenIds.has(habit.id)) continue;
      seenIds.add(habit.id);
      extraHabits.push(habit);
      habitLogs[habit.id] = {};
    }

    dispatch({
      type: 'RESET_DEMO_DATA',
      habits: [...fresh.habits, ...extraHabits],
      habitLogs,
      salahLogs: fresh.salahLogs,
      qazaBank: fresh.qazaBank,
      month: today.getMonth(),
      year: today.getFullYear()
    });
  };

  const resetDemoData = () => startFreshWithHabits([]);

  return {
    state,
    storageWarning,
    dismissStorageWarning: () => setStorageWarning(false),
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
  };
}
