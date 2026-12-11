import {
  AppState,
  DailyReflection,
  DailySalahLog,
  FastingType,
  Habit,
  HabitCompletionStatus,
  HabitLogs,
  ObligatoryPrayerKey,
  PausePeriod,
  PauseReason,
  PrayerSettings,
  QazaBank,
  SalahLogs
} from '../types';
import {
  OBLIGATORY_PRAYER_KEYS,
  countCompletedPrayers,
  createEmptySalahLog,
  isPrayerCompleted
} from '../utils/salahUtils';
import { BackupPayload } from '../utils/storage';

export type TrackerAction =
  | { type: 'TOGGLE_THEME' }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'SET_MONTH'; month: number; year: number }
  | { type: 'SET_VIEW'; view: AppState['activeView'] }
  | { type: 'SET_FILTER'; category: string }
  | { type: 'TOGGLE_HABIT_DAY'; habitId: string; dateKey: string }
  | { type: 'UPDATE_SALAH_LOG'; dateKey: string; log: DailySalahLog }
  | { type: 'MARK_ALL_DONE_FOR_DATE'; dateKey: string; habitIds: string[] }
  | { type: 'UPDATE_QAZA_BANK'; bank: QazaBank }
  | { type: 'ADD_QAZA_TO_BANK'; prayer: ObligatoryPrayerKey; dateKey: string }
  | { type: 'SAVE_HABIT'; habit: Habit }
  | { type: 'DELETE_HABIT'; habitId: string }
  | { type: 'ARCHIVE_HABIT'; habitId: string; archived: boolean }
  | {
      type: 'REORDER_HABIT';
      habitId: string;
      direction: 'up' | 'down';
      visibleIds?: string[];
    }
  | { type: 'SAVE_REFLECTION'; dateKey: string; reflection: DailyReflection | null }
  | {
      type: 'START_PAUSE';
      id: string;
      startDate: string;
      reason: PauseReason;
      protectSpiritualHabits: boolean;
    }
  | { type: 'END_PAUSE'; pauseId: string; endDate: string }
  | { type: 'DELETE_PAUSE'; pauseId: string }
  | { type: 'SET_PRAYER_SETTINGS'; settings: PrayerSettings | undefined }
  | { type: 'SET_FASTING_LOG'; dateKey: string; fastingType: FastingType | null }
  | { type: 'ADJUST_QAZA_FASTS'; delta: number }
  | { type: 'RECORD_EXPORT'; exportedAt: string }
  | { type: 'COMPLETE_ONBOARDING' }
  | { type: 'ADD_HABITS_BATCH'; habits: Habit[] }
  | { type: 'RESTORE_BACKUP'; payload: BackupPayload }
  | {
      type: 'RESET_DEMO_DATA';
      habits: Habit[];
      habitLogs: HabitLogs;
      salahLogs: SalahLogs;
      qazaBank: QazaBank;
      month: number;
      year: number;
    };

export function getNextHabitStatus(current: HabitCompletionStatus): HabitCompletionStatus {
  if (current === 'done') return 'skipped';
  if (current === 'skipped') return 'none';
  return 'done';
}

export function trackerReducer(state: AppState, action: TrackerAction): AppState {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return {
        ...state,
        theme: state.theme === 'dark' ? 'light' : 'dark'
      };

    case 'TOGGLE_SOUND':
      return {
        ...state,
        soundEnabled: !state.soundEnabled
      };

    case 'SET_MONTH':
      return {
        ...state,
        selectedMonth: action.month,
        selectedYear: action.year
      };

    case 'SET_VIEW':
      return {
        ...state,
        activeView: action.view
      };

    case 'SET_FILTER':
      return {
        ...state,
        filterCategory: action.category
      };

    case 'TOGGLE_HABIT_DAY': {
      const current = state.habitLogs[action.habitId]?.[action.dateKey] || 'none';
      const nextStatus = getNextHabitStatus(current);
      return {
        ...state,
        habitLogs: {
          ...state.habitLogs,
          [action.habitId]: {
            ...(state.habitLogs[action.habitId] || {}),
            [action.dateKey]: nextStatus
          }
        }
      };
    }

    case 'UPDATE_SALAH_LOG': {
      const isAllDone = countCompletedPrayers(action.log) === 5;
      const salahHabit = state.habits.find(h => h.isSalah);
      let updatedHabitLogs = state.habitLogs;
      if (salahHabit) {
        updatedHabitLogs = {
          ...state.habitLogs,
          [salahHabit.id]: {
            ...(state.habitLogs[salahHabit.id] || {}),
            [action.dateKey]: isAllDone ? 'done' : 'none'
          }
        };
      }

      return {
        ...state,
        salahLogs: {
          ...state.salahLogs,
          [action.dateKey]: action.log
        },
        habitLogs: updatedHabitLogs
      };
    }

    case 'MARK_ALL_DONE_FOR_DATE': {
      const idSet = new Set(action.habitIds);
      if (idSet.size === 0) return state;

      const updatedHabitLogs: HabitLogs = { ...state.habitLogs };
      let updatedSalahLogs = state.salahLogs;

      state.habits.forEach(h => {
        if (!idSet.has(h.id)) return;
        if (h.isSalah) {
          const existing = state.salahLogs[action.dateKey] || createEmptySalahLog();
          const nextSalah: DailySalahLog = { ...existing };
          OBLIGATORY_PRAYER_KEYS.forEach(prayerKey => {
            if (!isPrayerCompleted(nextSalah[prayerKey])) {
              nextSalah[prayerKey] = 'completed';
            }
          });
          updatedSalahLogs = {
            ...updatedSalahLogs,
            [action.dateKey]: nextSalah
          };
          updatedHabitLogs[h.id] = {
            ...(updatedHabitLogs[h.id] || {}),
            [action.dateKey]: 'done'
          };
        } else {
          updatedHabitLogs[h.id] = {
            ...(updatedHabitLogs[h.id] || {}),
            [action.dateKey]: 'done'
          };
        }
      });

      return {
        ...state,
        habitLogs: updatedHabitLogs,
        salahLogs: updatedSalahLogs
      };
    }

    case 'UPDATE_QAZA_BANK':
      return {
        ...state,
        qazaBank: action.bank
      };

    case 'ADD_QAZA_TO_BANK': {
      const current = state.qazaBank[action.prayer] || 0;
      const newBank: QazaBank = {
        ...state.qazaBank,
        [action.prayer]: current + 1,
        history: [
          {
            date: action.dateKey,
            prayer: action.prayer,
            type: 'added',
            count: 1
          },
          ...(state.qazaBank.history || []).slice(0, 19)
        ]
      };
      return {
        ...state,
        qazaBank: newBank
      };
    }

    case 'SAVE_HABIT': {
      const exists = state.habits.some(h => h.id === action.habit.id);
      const updatedHabits = exists
        ? state.habits.map(h => (h.id === action.habit.id ? action.habit : h))
        : [...state.habits, action.habit];
      const updatedLogs = exists
        ? state.habitLogs
        : {
            ...state.habitLogs,
            [action.habit.id]: {}
          };

      return {
        ...state,
        habits: updatedHabits,
        habitLogs: updatedLogs
      };
    }

    case 'DELETE_HABIT': {
      const target = state.habits.find(h => h.id === action.habitId);
      if (!target || target.isSalah) return state;

      const updatedLogs = { ...state.habitLogs };
      delete updatedLogs[action.habitId];

      return {
        ...state,
        habits: state.habits.filter(h => h.id !== action.habitId),
        habitLogs: updatedLogs
      };
    }

    case 'ARCHIVE_HABIT': {
      const target = state.habits.find(h => h.id === action.habitId);
      if (!target || target.isSalah) return state;

      return {
        ...state,
        habits: state.habits.map(h =>
          h.id === action.habitId ? { ...h, archived: action.archived } : h
        )
      };
    }

    case 'REORDER_HABIT': {
      const visibleOrder =
        action.visibleIds && action.visibleIds.length > 0
          ? action.visibleIds
          : state.habits.filter(h => !h.archived).map(h => h.id);

      const pos = visibleOrder.indexOf(action.habitId);
      if (pos === -1) return state;

      const targetPos = action.direction === 'up' ? pos - 1 : pos + 1;
      if (targetPos < 0 || targetPos >= visibleOrder.length) return state;

      const swapId = visibleOrder[targetPos];
      const idxA = state.habits.findIndex(h => h.id === action.habitId);
      const idxB = state.habits.findIndex(h => h.id === swapId);
      if (idxA === -1 || idxB === -1) return state;

      const nextHabits = [...state.habits];
      [nextHabits[idxA], nextHabits[idxB]] = [nextHabits[idxB], nextHabits[idxA]];

      return {
        ...state,
        habits: nextHabits
      };
    }

    case 'SAVE_REFLECTION': {
      const nextReflections = { ...(state.reflections || {}) };
      if (!action.reflection || (!action.reflection.note.trim() && !action.reflection.state)) {
        delete nextReflections[action.dateKey];
      } else {
        nextReflections[action.dateKey] = action.reflection;
      }
      return {
        ...state,
        reflections: nextReflections
      };
    }

    case 'START_PAUSE': {
      const existing = state.pausePeriods || [];
      // Close any previously active pause cleanly before starting a new one
      const closedExisting = existing.map(p =>
        !p.endDate
          ? { ...p, endDate: action.startDate < p.startDate ? p.startDate : action.startDate }
          : p
      );
      const newPeriod: PausePeriod = {
        id: action.id,
        startDate: action.startDate,
        reason: action.reason,
        protectSpiritualHabits: action.protectSpiritualHabits
      };
      return {
        ...state,
        pausePeriods: [newPeriod, ...closedExisting]
      };
    }

    case 'END_PAUSE': {
      const nextPauses = (state.pausePeriods || []).map(p => {
        if (p.id !== action.pauseId) return p;
        const safeEnd = action.endDate < p.startDate ? p.startDate : action.endDate;
        return { ...p, endDate: safeEnd };
      });
      return {
        ...state,
        pausePeriods: nextPauses
      };
    }

    case 'DELETE_PAUSE': {
      return {
        ...state,
        pausePeriods: (state.pausePeriods || []).filter(p => p.id !== action.pauseId)
      };
    }

    case 'SET_PRAYER_SETTINGS': {
      return {
        ...state,
        prayerSettings: action.settings
      };
    }

    case 'SET_FASTING_LOG': {
      const nextFastingLogs = { ...(state.fastingLogs || {}) };
      if (!action.fastingType) {
        delete nextFastingLogs[action.dateKey];
      } else {
        nextFastingLogs[action.dateKey] = action.fastingType;
      }
      return {
        ...state,
        fastingLogs: nextFastingLogs
      };
    }

    case 'ADJUST_QAZA_FASTS': {
      const current = state.qazaFastsDue ?? 0;
      return {
        ...state,
        qazaFastsDue: Math.max(0, current + action.delta)
      };
    }

    case 'RECORD_EXPORT':
      return {
        ...state,
        lastExportedAt: action.exportedAt
      };

    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        onboardingCompleted: true
      };

    case 'ADD_HABITS_BATCH': {
      if (action.habits.length === 0) return state;
      const existingIds = new Set(state.habits.map(h => h.id));
      const additions = action.habits.filter(h => !existingIds.has(h.id));
      if (additions.length === 0) return state;

      const updatedLogs: HabitLogs = { ...state.habitLogs };
      additions.forEach(h => {
        if (!updatedLogs[h.id]) {
          updatedLogs[h.id] = {};
        }
      });

      return {
        ...state,
        habits: [...state.habits, ...additions],
        habitLogs: updatedLogs
      };
    }

    case 'RESTORE_BACKUP':
      return {
        ...state,
        habits: action.payload.habits,
        habitLogs: action.payload.habitLogs,
        salahLogs: action.payload.salahLogs,
        qazaBank: action.payload.qazaBank,
        reflections: action.payload.reflections || {},
        pausePeriods: action.payload.pausePeriods || [],
        prayerSettings: action.payload.prayerSettings ?? state.prayerSettings,
        fastingLogs: action.payload.fastingLogs || {},
        qazaFastsDue: action.payload.qazaFastsDue ?? 0,
        filterCategory: 'all',
        onboardingCompleted: true
      };

    case 'RESET_DEMO_DATA':
      return {
        ...state,
        habits: action.habits,
        habitLogs: action.habitLogs,
        salahLogs: action.salahLogs,
        qazaBank: action.qazaBank,
        reflections: {},
        pausePeriods: [],
        fastingLogs: {},
        qazaFastsDue: 0,
        selectedMonth: action.month,
        selectedYear: action.year,
        filterCategory: 'all',
        onboardingCompleted: true
      };
  }
}
