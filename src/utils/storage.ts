import {
  Habit,
  HabitCategory,
  HabitCompletionStatus,
  HabitFrequency,
  HabitLogs,
  SalahLogs,
  QazaBank,
  QazaPrayerKey,
  AppState,
  PrayerStatus,
  DailyReflections,
  FastingLogs,
  FastingType,
  PausePeriod,
  PauseReason,
  PrayerCalculationMethodKey,
  PrayerMadhabKey,
  PrayerSettings,
  RawatibKey,
  ReflectionState
} from '../types';
import { formatDateKey } from './dateUtils';
import { OBLIGATORY_PRAYER_KEYS, countRawatibRakats } from './salahUtils';

const STORAGE_KEY = 'monthly_habit_tracker_v1';

const VALID_CATEGORIES = new Set<HabitCategory>([
  'Spiritual',
  'Health',
  'Fitness',
  'Productivity',
  'Mindfulness',
  'Learning',
  'Personal'
]);
const VALID_FREQUENCIES = new Set<HabitFrequency>(['daily', 'weekdays', 'weekends', 'flexible']);
const VALID_HABIT_STATUSES = new Set<HabitCompletionStatus>(['done', 'skipped', 'none']);
const VALID_PRAYER_STATUSES = new Set<PrayerStatus>([
  'unlogged',
  'completed',
  'jamaah',
  'late',
  'missed',
  'excused'
]);
const VALID_QAZA_PRAYERS = new Set<QazaPrayerKey>([
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
  'witr'
]);
const VALID_REFLECTION_STATES = new Set<ReflectionState>([
  'grateful',
  'peaceful',
  'focused',
  'striving',
  'tired'
]);
const VALID_PAUSE_REASONS = new Set<PauseReason>([
  'exemption',
  'travel',
  'illness',
  'other'
]);
const VALID_CALC_METHODS = new Set<PrayerCalculationMethodKey>([
  'MuslimWorldLeague',
  'NorthAmerica',
  'UmmAlQura',
  'Egyptian',
  'Karachi',
  'MoonsightingCommittee',
  'Dubai',
  'Singapore',
  'Turkey'
]);
const VALID_MADHABS = new Set<PrayerMadhabKey>(['shafi', 'hanafi']);
const VALID_FASTING_TYPES = new Set<FastingType>([
  'sunnah',
  'qaza',
  'ramadan',
  'shawwal',
  'nafl'
]);
const VALID_RAWATIB_KEYS = new Set<RawatibKey>([
  'fajrBefore',
  'dhuhrBefore',
  'dhuhrAfter',
  'maghribAfter',
  'ishaAfter'
]);

export interface BackupPayload {
  habits: Habit[];
  habitLogs: HabitLogs;
  salahLogs: SalahLogs;
  qazaBank: QazaBank;
  reflections?: DailyReflections;
  pausePeriods?: PausePeriod[];
  prayerSettings?: PrayerSettings;
  fastingLogs?: FastingLogs;
  qazaFastsDue?: number;
}

const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'] as const;

function hasDangerousKey(obj: Record<string, unknown>): boolean {
  return DANGEROUS_KEYS.some(key => Object.prototype.hasOwnProperty.call(obj, key));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function validateBackupPayload(data: unknown): data is BackupPayload {
  if (!isPlainObject(data) || hasDangerousKey(data)) return false;
  const { habits, habitLogs, salahLogs, qazaBank } = data;

  if (!Array.isArray(habits)) return false;
  const habitsValid = habits.every(
    item =>
      isPlainObject(item) &&
      typeof item.id === 'string' &&
      item.id.length > 0 &&
      typeof item.name === 'string' &&
      item.name.length > 0 &&
      (item.description === undefined || typeof item.description === 'string') &&
      typeof item.category === 'string' &&
      VALID_CATEGORIES.has(item.category as HabitCategory) &&
      typeof item.frequency === 'string' &&
      VALID_FREQUENCIES.has(item.frequency as HabitFrequency) &&
      typeof item.color === 'string' &&
      typeof item.icon === 'string' &&
      typeof item.createdAt === 'string' &&
      (item.isSalah === undefined || typeof item.isSalah === 'boolean') &&
      (item.archived === undefined || typeof item.archived === 'boolean') &&
      (item.targetPerMonth === undefined ||
        (typeof item.targetPerMonth === 'number' &&
          Number.isFinite(item.targetPerMonth) &&
          item.targetPerMonth > 0))
  );
  if (!habitsValid) return false;

  if (!isPlainObject(habitLogs) || hasDangerousKey(habitLogs)) return false;
  const habitLogsValid = Object.values(habitLogs).every(
    perHabit =>
      isPlainObject(perHabit) &&
      !hasDangerousKey(perHabit) &&
      Object.values(perHabit).every(
        status => typeof status === 'string' && VALID_HABIT_STATUSES.has(status as HabitCompletionStatus)
      )
  );
  if (!habitLogsValid) return false;

  if (!isPlainObject(salahLogs) || hasDangerousKey(salahLogs)) return false;
  const salahLogsValid = Object.values(salahLogs).every(
    dayLog =>
      isPlainObject(dayLog) &&
      OBLIGATORY_PRAYER_KEYS.every(
        key => typeof dayLog[key] === 'string' && VALID_PRAYER_STATUSES.has(dayLog[key] as PrayerStatus)
      ) &&
      (dayLog.notes === undefined || typeof dayLog.notes === 'string') &&
      (dayLog.tahajjud === undefined || typeof dayLog.tahajjud === 'boolean') &&
      (dayLog.duha === undefined || typeof dayLog.duha === 'boolean') &&
      (dayLog.rawatib === undefined ||
        (isPlainObject(dayLog.rawatib) &&
          !hasDangerousKey(dayLog.rawatib) &&
          Object.entries(dayLog.rawatib).every(
            ([key, val]) => VALID_RAWATIB_KEYS.has(key as RawatibKey) && typeof val === 'boolean'
          )))
  );
  if (!salahLogsValid) return false;

  if (!isPlainObject(qazaBank)) return false;
  const obligatoryCountsValid = OBLIGATORY_PRAYER_KEYS.every(key =>
    isNonNegativeNumber(qazaBank[key])
  );
  if (!obligatoryCountsValid) return false;
  if (qazaBank.witr !== undefined && !isNonNegativeNumber(qazaBank.witr)) return false;
  if (qazaBank.history !== undefined) {
    if (!Array.isArray(qazaBank.history)) return false;
    const historyValid = qazaBank.history.every(
      entry =>
        isPlainObject(entry) &&
        typeof entry.date === 'string' &&
        typeof entry.prayer === 'string' &&
        VALID_QAZA_PRAYERS.has(entry.prayer as QazaPrayerKey) &&
        (entry.type === 'repaid' || entry.type === 'added') &&
        isNonNegativeNumber(entry.count)
    );
    if (!historyValid) return false;
  }

  if (data.reflections !== undefined) {
    if (!isPlainObject(data.reflections) || hasDangerousKey(data.reflections)) return false;
    const reflectionsValid = Object.values(data.reflections).every(
      entry =>
        isPlainObject(entry) &&
        typeof entry.note === 'string' &&
        typeof entry.updatedAt === 'string' &&
        (entry.state === undefined ||
          (typeof entry.state === 'string' &&
            VALID_REFLECTION_STATES.has(entry.state as ReflectionState)))
    );
    if (!reflectionsValid) return false;
  }

  if (data.pausePeriods !== undefined) {
    if (!Array.isArray(data.pausePeriods)) return false;
    const pausesValid = data.pausePeriods.every(
      period =>
        isPlainObject(period) &&
        typeof period.id === 'string' &&
        typeof period.startDate === 'string' &&
        (period.endDate === undefined || typeof period.endDate === 'string') &&
        typeof period.reason === 'string' &&
        VALID_PAUSE_REASONS.has(period.reason as PauseReason) &&
        typeof period.protectSpiritualHabits === 'boolean'
    );
    if (!pausesValid) return false;
  }

  if (data.prayerSettings !== undefined) {
    if (!isPlainObject(data.prayerSettings)) return false;
    const ps = data.prayerSettings;
    const validLat = typeof ps.latitude === 'number' && Number.isFinite(ps.latitude) && ps.latitude >= -90 && ps.latitude <= 90;
    const validLng = typeof ps.longitude === 'number' && Number.isFinite(ps.longitude) && ps.longitude >= -180 && ps.longitude <= 180;
    const validLabel = typeof ps.locationLabel === 'string';
    const validMethod = typeof ps.method === 'string' && VALID_CALC_METHODS.has(ps.method as PrayerCalculationMethodKey);
    const validMadhab = typeof ps.madhab === 'string' && VALID_MADHABS.has(ps.madhab as PrayerMadhabKey);
    const validTz = ps.timeZone === undefined || typeof ps.timeZone === 'string';
    if (!validLat || !validLng || !validLabel || !validMethod || !validMadhab || !validTz) return false;
  }

  if (data.fastingLogs !== undefined) {
    if (!isPlainObject(data.fastingLogs) || hasDangerousKey(data.fastingLogs)) return false;
    const fastingValid = Object.values(data.fastingLogs).every(
      val => typeof val === 'string' && VALID_FASTING_TYPES.has(val as FastingType)
    );
    if (!fastingValid) return false;
  }

  if (data.qazaFastsDue !== undefined && !isNonNegativeNumber(data.qazaFastsDue)) {
    return false;
  }

  return true;
}

export const DEFAULT_SALAH_HABIT: Habit = {
  id: 'salah-daily',
  name: 'Daily Salah (5 Prayers)',
  description: "Fajr, Dhuhr, Asr, Maghrib, Isha with on-time and Jama'ah logging",
  category: 'Spiritual',
  color: '#8A6427',
  icon: 'Moon',
  frequency: 'daily',
  isSalah: true,
  createdAt: '2026-01-01'
};

export const EMPTY_QAZA_BANK: QazaBank = {
  fajr: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
  witr: 0,
  history: []
};

export interface StarterHabitSuggestion {
  id: string;
  name: string;
  description: string;
  category: HabitCategory;
  color: string;
  icon: string;
  frequency: HabitFrequency;
}

export const STARTER_HABIT_SUGGESTIONS: readonly StarterHabitSuggestion[] = [
  {
    id: 'quran-recitation',
    name: 'Quran Recitation & Tadabbur',
    description: "Read at least 1 Rub' al-Hizb (~2.5 pages) with reflection",
    category: 'Spiritual',
    color: '#2A6F6D',
    icon: 'BookOpen',
    frequency: 'daily'
  },
  {
    id: 'morning-evening-adhkar',
    name: 'Morning & Evening Adhkar',
    description: 'Recite morning and evening Adhkar (remembrances)',
    category: 'Spiritual',
    color: '#3F6C7A',
    icon: 'Sparkles',
    frequency: 'daily'
  },
  {
    id: 'reading-books',
    name: 'Read 20 Pages',
    description: 'Beneficial reading, Islamic knowledge, or study',
    category: 'Learning',
    color: '#526B5D',
    icon: 'BookMarked',
    frequency: 'daily'
  },
  {
    id: 'daily-walk',
    name: 'Daily Walk / Movement',
    description: '20–30 minutes of brisk walking or mobility',
    category: 'Fitness',
    color: '#7C5D4F',
    icon: 'Footprints',
    frequency: 'daily'
  },
  {
    id: 'hydration-water',
    name: 'Hydrate 2.5L Water',
    description: 'Stay consistently hydrated through the day',
    category: 'Health',
    color: '#5B6472',
    icon: 'Droplets',
    frequency: 'daily'
  }
];

export const INITIAL_HABITS: Habit[] = [
  DEFAULT_SALAH_HABIT,
  {
    id: 'quran-recitation',
    name: 'Quran Recitation & Tadabbur',
    description: "Read at least 1 Rub' al-Hizb (~2.5 pages) with reflection",
    category: 'Spiritual',
    color: '#2A6F6D',
    icon: 'BookOpen',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'morning-evening-adhkar',
    name: 'Morning & Evening Adhkar',
    description: 'Recite morning and evening Adhkar (remembrances)',
    category: 'Spiritual',
    color: '#3F6C7A',
    icon: 'Sparkles',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'hydration-water',
    name: 'Drink 2.5L Water',
    description: 'Stay properly hydrated throughout the day',
    category: 'Health',
    color: '#5B6472',
    icon: 'Droplets',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'daily-workout',
    name: '30 Min Workout / Movement',
    description: 'Strength training, cardio, or active mobility',
    category: 'Fitness',
    color: '#7C5D4F',
    icon: 'Dumbbell',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'daily-steps',
    name: '10,000 Daily Steps',
    description: 'Outdoor walking or brisk daily step goal',
    category: 'Fitness',
    color: '#6D6A5E',
    icon: 'Footprints',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'reading-books',
    name: 'Read 20 Pages of a Book',
    description: 'Non-fiction, Islamic knowledge, or personal growth',
    category: 'Learning',
    color: '#526B5D',
    icon: 'BookMarked',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'deep-work-focus',
    name: 'Deep Work Session (90 Mins)',
    description: 'Uninterrupted flow state on priority projects without notifications',
    category: 'Productivity',
    color: '#3F6C7A',
    icon: 'Zap',
    frequency: 'weekdays',
    createdAt: '2026-01-01'
  },
  {
    id: 'early-sleep',
    name: 'Sleep by 11:15 PM',
    description: 'Rest early for early morning wakefulness and Fajr',
    category: 'Health',
    color: '#5B6472',
    icon: 'BedDouble',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'healthy-eating',
    name: 'Clean Nutrition & No Refined Sugar',
    description: 'Wholesome balanced meals and mindful eating',
    category: 'Health',
    color: '#526B5D',
    icon: 'Apple',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'daily-journaling',
    name: 'Evening Reflection & Journal',
    description: 'Daily gratitude, muhasabah (self-reckoning), and priorities',
    category: 'Mindfulness',
    color: '#8A5648',
    icon: 'PenTool',
    frequency: 'daily',
    createdAt: '2026-01-01'
  },
  {
    id: 'skill-practice',
    name: 'Code / Skill Development (45m)',
    description: 'Deliberate practice on engineering and creative skills',
    category: 'Learning',
    color: '#2A6F6D',
    icon: 'Code',
    frequency: 'daily',
    createdAt: '2026-01-01'
  }
];

export const INITIAL_QAZA_BANK: QazaBank = {
  fajr: 14,
  dhuhr: 6,
  asr: 11,
  maghrib: 4,
  isha: 12,
  witr: 5,
  history: [
    { date: '2026-11-20', prayer: 'fajr', type: 'repaid', count: 1 },
    { date: '2026-11-21', prayer: 'asr', type: 'repaid', count: 1 },
    { date: '2026-11-22', prayer: 'dhuhr', type: 'repaid', count: 2 },
    { date: '2026-11-23', prayer: 'isha', type: 'repaid', count: 1 }
  ]
};

// Generate rich initial seed logs for the current month so the tracker is lively
export function generateSeedData(now: Date = new Date()): { habitLogs: HabitLogs; salahLogs: SalahLogs } {
  const habitLogs: HabitLogs = {};
  const salahLogs: SalahLogs = {};

  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  INITIAL_HABITS.forEach(h => {
    habitLogs[h.id] = {};
  });

  // Populate days up to today
  for (let d = 1; d <= currentDay; d++) {
    const date = new Date(currentYear, currentMonth, d);
    const dateKey = formatDateKey(date);
    const dayOfWeek = date.getDay(); // 0 = Sun, 6 = Sat

    // Salah details
    const fajrStatus = d % 7 === 2 ? 'late' : (d % 3 === 0 ? 'jamaah' : 'completed');
    const dhuhrStatus = dayOfWeek === 5 ? 'jamaah' : (d % 8 === 0 ? 'late' : 'completed');
    const asrStatus = d % 10 === 0 ? 'late' : (d % 5 === 0 ? 'jamaah' : 'completed');
    const maghribStatus = d % 4 === 0 ? 'jamaah' : 'completed';
    const ishaStatus = d % 6 === 0 ? 'jamaah' : (d % 11 === 0 ? 'late' : 'completed');

    salahLogs[dateKey] = {
      fajr: fajrStatus,
      dhuhr: dhuhrStatus,
      asr: asrStatus,
      maghrib: maghribStatus,
      isha: ishaStatus,
      tahajjud: d % 4 === 0,
      duha: d % 3 === 1
    };

    // Mark Daily Salah habit as done if all 5 are completed/late/jamaah
    habitLogs['salah-daily'][dateKey] = 'done';

    // Seed other habits with high realistic consistency (75% - 95%)
    INITIAL_HABITS.forEach(h => {
      if (h.id === 'salah-daily') return;

      // Deterministic pseudo-random based on id and day
      const charCodeSum = h.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      let probability = 0.82;
      if (h.id === 'deep-work-focus' && isWeekend) probability = 0.2;
      if (h.id === 'daily-steps' && isWeekend) probability = 0.92;
      if (h.id === 'quran-recitation') probability = 0.88;

      const val = ((d * 13 + charCodeSum * 7) % 100) / 100;
      if (val < probability) {
        habitLogs[h.id][dateKey] = 'done';
      } else if (val > 0.95 && d % 5 === 0) {
        habitLogs[h.id][dateKey] = 'skipped';
      }
    });
  }

  return { habitLogs, salahLogs };
}

export function createFreshAppState(now: Date = new Date()): AppState {
  const salahHabit: Habit = {
    ...DEFAULT_SALAH_HABIT,
    createdAt: formatDateKey(now)
  };
  return {
    habits: [salahHabit],
    habitLogs: { [salahHabit.id]: {} },
    salahLogs: {},
    qazaBank: { ...EMPTY_QAZA_BANK, history: [] },
    reflections: {},
    pausePeriods: [],
    fastingLogs: {},
    qazaFastsDue: 0,
    selectedMonth: now.getMonth(),
    selectedYear: now.getFullYear(),
    activeView: 'today',
    filterCategory: 'all',
    soundEnabled: true,
    theme: 'dark',
    onboardingCompleted: false
  };
}

export function createSampleAppState(now: Date = new Date()): AppState {
  const seedData = generateSeedData(now);
  return {
    habits: INITIAL_HABITS.map(habit => ({ ...habit })),
    habitLogs: seedData.habitLogs,
    salahLogs: seedData.salahLogs,
    qazaBank: { ...INITIAL_QAZA_BANK, history: [] },
    reflections: {},
    pausePeriods: [],
    fastingLogs: {},
    qazaFastsDue: 0,
    selectedMonth: now.getMonth(),
    selectedYear: now.getFullYear(),
    activeView: 'today',
    filterCategory: 'all',
    soundEnabled: true,
    theme: 'dark',
    onboardingCompleted: false
  };
}

export function loadAppState(): AppState {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized) {
      const parsed: unknown = JSON.parse(serialized);
      // Validate structure
      if (validateBackupPayload(parsed)) {
        const meta = parsed as unknown as Partial<AppState>;
        const today = new Date();
        return {
          habits: parsed.habits,
          habitLogs: parsed.habitLogs,
          salahLogs: parsed.salahLogs,
          qazaBank: parsed.qazaBank,
          reflections: parsed.reflections || {},
          pausePeriods: parsed.pausePeriods || [],
          prayerSettings: parsed.prayerSettings,
          fastingLogs: parsed.fastingLogs || {},
          qazaFastsDue: parsed.qazaFastsDue ?? 0,
          selectedMonth: typeof meta.selectedMonth === 'number' ? meta.selectedMonth : today.getMonth(),
          selectedYear: typeof meta.selectedYear === 'number' ? meta.selectedYear : today.getFullYear(),
          activeView:
            meta.activeView === 'matrix' ||
            meta.activeView === 'today' ||
            meta.activeView === 'salah' ||
            meta.activeView === 'analytics'
              ? meta.activeView
              : 'today',
          filterCategory: typeof meta.filterCategory === 'string' ? meta.filterCategory : 'all',
          soundEnabled: typeof meta.soundEnabled === 'boolean' ? meta.soundEnabled : true,
          theme: meta.theme === 'light' || meta.theme === 'dark' ? meta.theme : 'dark',
          lastExportedAt: typeof meta.lastExportedAt === 'string' ? meta.lastExportedAt : undefined,
          // Returning users with pre-existing localStorage data skip first-time onboarding
          onboardingCompleted:
            typeof meta.onboardingCompleted === 'boolean' ? meta.onboardingCompleted : true
        };
      }
    }
  } catch (e) {
    console.error('Failed to load state from localStorage', e);
  }

  // First-time launch: show preloaded sample data so users can explore before clearing
  return createSampleAppState();
}

export function saveAppState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.error('Failed to save state to localStorage', e);
    return false;
  }
}

export function exportDataAsJSON(state: AppState): string {
  return JSON.stringify({
    version: '1.1',
    exportDate: new Date().toISOString(),
    habits: state.habits,
    habitLogs: state.habitLogs,
    salahLogs: state.salahLogs,
    qazaBank: state.qazaBank,
    reflections: state.reflections || {},
    pausePeriods: state.pausePeriods || [],
    ...(state.prayerSettings ? { prayerSettings: state.prayerSettings } : {}),
    fastingLogs: state.fastingLogs || {},
    qazaFastsDue: state.qazaFastsDue ?? 0
  }, null, 2);
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns true if the user has never exported after 30+ days of logged history,
 * or if their last JSON export is 30+ days old.
 */
export function needsBackupReminder(
  state: Pick<AppState, 'lastExportedAt' | 'habitLogs' | 'salahLogs' | 'onboardingCompleted'>,
  now: Date = new Date()
): boolean {
  if (state.onboardingCompleted === false) {
    return false;
  }
  if (state.lastExportedAt) {
    const exportedTime = Date.parse(state.lastExportedAt);
    if (Number.isFinite(exportedTime)) {
      return now.getTime() - exportedTime >= THIRTY_DAYS_MS;
    }
  }

  let earliestKey: string | null = null;
  for (const key of Object.keys(state.salahLogs)) {
    if (DATE_KEY_PATTERN.test(key) && (!earliestKey || key < earliestKey)) {
      earliestKey = key;
    }
  }
  for (const perHabit of Object.values(state.habitLogs)) {
    for (const key of Object.keys(perHabit)) {
      if (DATE_KEY_PATTERN.test(key) && (!earliestKey || key < earliestKey)) {
        earliestKey = key;
      }
    }
  }

  if (!earliestKey) return false;
  const [y, m, d] = earliestKey.split('-').map(Number);
  const earliestDate = new Date(y, m - 1, d);
  return now.getTime() - earliestDate.getTime() >= THIRTY_DAYS_MS;
}

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula triggers before RFC-4180 quoting
  const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

/**
 * Exports all Salah, fasting, reflection, and habit logs as a clean RFC-4180 CSV spreadsheet.
 */
export function exportDataAsCSV(state: AppState): string {
  const dateKeys = new Set<string>();

  Object.keys(state.salahLogs).forEach(k => dateKeys.add(k));
  Object.values(state.habitLogs).forEach(perHabit => {
    Object.keys(perHabit).forEach(k => dateKeys.add(k));
  });
  Object.keys(state.fastingLogs || {}).forEach(k => dateKeys.add(k));
  Object.keys(state.reflections || {}).forEach(k => dateKeys.add(k));

  const sortedDates = Array.from(dateKeys).sort((a, b) => a.localeCompare(b));

  const headers = [
    'Date',
    'Fajr',
    'Dhuhr',
    'Asr',
    'Maghrib',
    'Isha',
    'Tahajjud',
    'Duha',
    'Rawatib',
    'Fasting',
    'Reflection State',
    'Reflection Note',
    ...state.habits.map(h => (h.archived ? `${h.name} (Archived)` : h.name))
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const dateKey of sortedDates) {
    const salah = state.salahLogs[dateKey];
    const reflection = state.reflections?.[dateKey];
    const fasting = state.fastingLogs?.[dateKey] || '';
    const rawatibCount = salah ? countRawatibRakats(salah) : 0;

    const cells: string[] = [
      dateKey,
      salah?.fajr || 'unlogged',
      salah?.dhuhr || 'unlogged',
      salah?.asr || 'unlogged',
      salah?.maghrib || 'unlogged',
      salah?.isha || 'unlogged',
      salah?.tahajjud ? 'yes' : 'no',
      salah?.duha ? 'yes' : 'no',
      `${rawatibCount}/12`,
      fasting,
      reflection?.state || '',
      reflection?.note || '',
      ...state.habits.map(h => state.habitLogs[h.id]?.[dateKey] || 'none')
    ];

    rows.push(cells.map(escapeCsvCell).join(','));
  }

  return rows.join('\n');
}
