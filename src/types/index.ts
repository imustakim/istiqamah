export type HabitCategory =
  | 'Spiritual'
  | 'Health'
  | 'Fitness'
  | 'Productivity'
  | 'Mindfulness'
  | 'Learning'
  | 'Personal';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'flexible';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  category: HabitCategory;
  color: string; // Tailwind color token or hex
  icon: string; // Lucide icon key
  frequency: HabitFrequency;
  targetPerMonth?: number;
  isSalah?: boolean; // If true, linked to Salah detailed logs
  archived?: boolean;
  createdAt: string;
}

// Prayer keys & statuses
export type ObligatoryPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type QazaPrayerKey = ObligatoryPrayerKey | 'witr';
export type LoggedPrayerStatus = 'completed' | 'jamaah' | 'late' | 'missed' | 'excused';
export type PrayerStatus = 'unlogged' | LoggedPrayerStatus;

export type RawatibKey =
  | 'fajrBefore'
  | 'dhuhrBefore'
  | 'dhuhrAfter'
  | 'maghribAfter'
  | 'ishaAfter';

export interface RawatibLog {
  fajrBefore?: boolean; // 2 rak'ahs before Fajr
  dhuhrBefore?: boolean; // 4 rak'ahs before Dhuhr
  dhuhrAfter?: boolean; // 2 rak'ahs after Dhuhr
  maghribAfter?: boolean; // 2 rak'ahs after Maghrib
  ishaAfter?: boolean; // 2 rak'ahs after Isha
}

export interface DailySalahLog {
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  // Optional extra prayers
  tahajjud?: boolean;
  duha?: boolean;
  rawatib?: RawatibLog;
  notes?: string;
}

export type ReflectionState = 'grateful' | 'peaceful' | 'focused' | 'striving' | 'tired';

export interface DailyReflection {
  note: string;
  state?: ReflectionState;
  updatedAt: string;
}

export interface DailyReflections {
  // Format: [YYYY-MM-DD]: DailyReflection
  [dateString: string]: DailyReflection;
}

export type PauseReason = 'exemption' | 'travel' | 'illness' | 'other';

export interface PausePeriod {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (undefined = active/ongoing)
  reason: PauseReason;
  protectSpiritualHabits: boolean;
}

export type PrayerCalculationMethodKey =
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'Karachi'
  | 'MoonsightingCommittee'
  | 'Dubai'
  | 'Singapore'
  | 'Turkey';

export type PrayerMadhabKey = 'shafi' | 'hanafi';

export interface PrayerSettings {
  latitude: number;
  longitude: number;
  locationLabel: string;
  method: PrayerCalculationMethodKey;
  madhab: PrayerMadhabKey;
  timeZone?: string;
}

export type FastingType = 'sunnah' | 'qaza' | 'ramadan' | 'shawwal' | 'nafl';

export interface FastingLogs {
  // Format: [YYYY-MM-DD]: FastingType
  [dateString: string]: FastingType;
}

export type HabitCompletionStatus = 'done' | 'skipped' | 'none';

export interface HabitLogs {
  // Format: [habitId]: { [YYYY-MM-DD]: HabitCompletionStatus }
  [habitId: string]: {
    [dateString: string]: HabitCompletionStatus;
  };
}

export interface SalahLogs {
  // Format: [YYYY-MM-DD]: DailySalahLog
  [dateString: string]: DailySalahLog;
}

export interface QazaBank {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  witr?: number;
  history?: Array<{
    date: string;
    prayer: QazaPrayerKey;
    type: 'repaid' | 'added';
    count: number;
  }>;
}

export interface AppState {
  habits: Habit[];
  habitLogs: HabitLogs;
  salahLogs: SalahLogs;
  qazaBank: QazaBank;
  reflections?: DailyReflections;
  pausePeriods?: PausePeriod[];
  prayerSettings?: PrayerSettings;
  fastingLogs?: FastingLogs;
  qazaFastsDue?: number;
  selectedMonth: number; // 0-11
  selectedYear: number; // e.g. 2026
  activeView: 'matrix' | 'today' | 'salah' | 'analytics';
  filterCategory: string; // 'all' or HabitCategory
  soundEnabled: boolean;
  theme: 'light' | 'dark';
  lastExportedAt?: string;
  onboardingCompleted?: boolean;
}
