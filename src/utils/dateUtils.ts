import { Habit, HabitFrequency, HabitLogs, PausePeriod, SalahLogs } from '../types';
import {
  OBLIGATORY_PRAYER_KEYS,
  getPauseForDate,
  hasLoggedObligatoryPrayer,
  isPrayerCompleted
} from './salahUtils';

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export interface MonthDayItem {
  dayNumber: number;
  dateKey: string;
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ...
  isWeekend: boolean;
  isToday: boolean;
  isPastOrToday: boolean;
  dayNameShort: string;
}

export interface MonthWeekGroup {
  weekIndex: number;
  label: string;
  days: Array<MonthDayItem | null>;
  hasToday: boolean;
}

export function getMonthDaysArray(
  year: number,
  monthIndex: number,
  referenceDate: Date = new Date()
): MonthDayItem[] {
  const totalDays = getDaysInMonth(year, monthIndex);
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const todayKey = formatDateKey(ref);

  const days: MonthDayItem[] = [];
  const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(year, monthIndex, d);
    date.setHours(0, 0, 0, 0);
    const dateKey = formatDateKey(date);
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isToday = dateKey === todayKey;
    const isPastOrToday = date.getTime() <= ref.getTime();

    days.push({
      dayNumber: d,
      dateKey,
      dayOfWeek,
      isWeekend,
      isToday,
      isPastOrToday,
      dayNameShort: dayNames[dayOfWeek]
    });
  }

  return days;
}

/**
 * Partitions a calendar month into Sunday-to-Saturday 7-column week rows with null padding
 * for leading and trailing out-of-month slots.
 */
export function getMonthWeeks(
  year: number,
  monthIndex: number,
  referenceDate: Date = new Date()
): MonthWeekGroup[] {
  const monthDays = getMonthDaysArray(year, monthIndex, referenceDate);
  if (monthDays.length === 0) return [];

  const leadingEmpty = monthDays[0].dayOfWeek;
  const padded: Array<MonthDayItem | null> = [
    ...Array<null>(leadingEmpty).fill(null),
    ...monthDays
  ];
  while (padded.length % 7 !== 0) {
    padded.push(null);
  }

  const shortMonth = getMonthName(monthIndex).slice(0, 3);
  const weeks: MonthWeekGroup[] = [];

  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    const inMonth = slice.filter((d): d is MonthDayItem => d !== null);
    const first = inMonth[0];
    const last = inMonth[inMonth.length - 1];
    const label =
      first && last
        ? first.dayNumber === last.dayNumber
          ? `${shortMonth} ${first.dayNumber}`
          : `${shortMonth} ${first.dayNumber}–${last.dayNumber}`
        : shortMonth;

    weeks.push({
      weekIndex: weeks.length,
      label,
      days: slice,
      hasToday: inMonth.some(d => d.isToday)
    });
  }

  return weeks;
}

export function getMonthName(monthIndex: number): string {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return names[monthIndex];
}

export function isScheduledDay(frequency: HabitFrequency, dayOfWeek: number): boolean {
  if (frequency === 'weekdays') return dayOfWeek >= 1 && dayOfWeek <= 5;
  if (frequency === 'weekends') return dayOfWeek === 0 || dayOfWeek === 6;
  return true;
}

export function isHabitDoneOnDate(
  habit: Habit,
  dateKey: string,
  habitLogs: HabitLogs,
  salahLogs: SalahLogs,
  pausePeriods?: readonly PausePeriod[],
  maxOpenDateKey?: string
): boolean {
  if (habit.isSalah) {
    return getSalahDailyScore(salahLogs, dateKey, pausePeriods, maxOpenDateKey).isPerfect;
  }
  return habitLogs[habit.id]?.[dateKey] === 'done';
}

export function isHabitPausedOnDate(
  habit: Habit,
  dateKey: string,
  pausePeriods?: readonly PausePeriod[],
  maxOpenDateKey?: string
): boolean {
  const pause = getPauseForDate(pausePeriods, dateKey, maxOpenDateKey);
  if (!pause) return false;
  if (habit.isSalah) return true;
  return pause.protectSpiritualHabits && habit.category === 'Spiritual';
}

export function isPausedUnloggedSalahDay(
  habit: Habit,
  dateKey: string,
  salahLogs: SalahLogs,
  pausePeriods?: readonly PausePeriod[],
  maxOpenDateKey?: string
): boolean {
  return Boolean(
    habit.isSalah &&
      isHabitPausedOnDate(habit, dateKey, pausePeriods, maxOpenDateKey) &&
      !hasLoggedObligatoryPrayer(salahLogs[dateKey])
  );
}

export function isHabitSkippedOnDate(
  habit: Habit,
  dateKey: string,
  habitLogs: HabitLogs,
  pausePeriods?: readonly PausePeriod[],
  maxOpenDateKey?: string
): boolean {
  if (isHabitPausedOnDate(habit, dateKey, pausePeriods, maxOpenDateKey)) return true;
  if (habit.isSalah) return false;
  return habitLogs[habit.id]?.[dateKey] === 'skipped';
}

// Calculate streak for a habit (derives Salah from salahLogs, respects frequency, skipped & paused days)
export function calculateHabitStreak(
  habit: Habit,
  habitLogs: HabitLogs,
  salahLogs: SalahLogs,
  referenceDate: Date = new Date(),
  pausePeriods?: readonly PausePeriod[]
): { currentStreak: number; bestStreak: number } {
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const todayKey = formatDateKey(ref);

  const sourceKeys = habit.isSalah
    ? Object.keys(salahLogs).filter(
        k => getSalahDailyScore(salahLogs, k, pausePeriods, todayKey).isPerfect
      )
    : Object.keys(habitLogs[habit.id] || {}).filter(k => habitLogs[habit.id][k] === 'done');

  const sortedDoneDates = sourceKeys.sort();
  if (sortedDoneDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const earliestDate = parseDateKey(sortedDoneDates[0]);
  const latestDate = parseDateKey(sortedDoneDates[sortedDoneDates.length - 1]);

  // Calculate best streak historically across all days from earliest to latest done date
  let bestStreak = 0;
  let runningStreak = 0;
  const cursor = new Date(earliestDate);
  cursor.setHours(0, 0, 0, 0);
  latestDate.setHours(0, 0, 0, 0);

  while (cursor.getTime() <= latestDate.getTime()) {
    const key = formatDateKey(cursor);
    if (isPausedUnloggedSalahDay(habit, key, salahLogs, pausePeriods, todayKey)) {
      // Paused unlogged Salah day preserves streak without artificially inflating it
    } else if (isHabitDoneOnDate(habit, key, habitLogs, salahLogs, pausePeriods, todayKey)) {
      runningStreak++;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
    } else if (
      isScheduledDay(habit.frequency, cursor.getDay()) &&
      !isHabitSkippedOnDate(habit, key, habitLogs, pausePeriods, todayKey)
    ) {
      runningStreak = 0;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  // Calculate current streak ending at today (or yesterday if today isn't completed yet)
  const checkDate = new Date(ref);

  if (
    isPausedUnloggedSalahDay(habit, todayKey, salahLogs, pausePeriods, todayKey) ||
    !isHabitDoneOnDate(habit, todayKey, habitLogs, salahLogs, pausePeriods, todayKey)
  ) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  let currentStreak = 0;
  earliestDate.setHours(0, 0, 0, 0);

  while (checkDate.getTime() >= earliestDate.getTime()) {
    const key = formatDateKey(checkDate);
    if (isPausedUnloggedSalahDay(habit, key, salahLogs, pausePeriods, todayKey)) {
      // Preserve streak across paused days without incrementing
    } else if (isHabitDoneOnDate(habit, key, habitLogs, salahLogs, pausePeriods, todayKey)) {
      currentStreak++;
    } else if (
      isScheduledDay(habit.frequency, checkDate.getDay()) &&
      !isHabitSkippedOnDate(habit, key, habitLogs, pausePeriods, todayKey)
    ) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak)
  };
}

// Calculate monthly stats for a habit (respects Salah source of truth, frequency, targetPerMonth, pause & elapsed days)
export function getHabitMonthlyStats(
  habit: Habit,
  habitLogs: HabitLogs,
  salahLogs: SalahLogs,
  year: number,
  monthIndex: number,
  referenceDate: Date = new Date(),
  pausePeriods?: readonly PausePeriod[]
): { completedCount: number; totalDays: number; completionRate: number; isCustomTarget: boolean } {
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const refKey = formatDateKey(ref);

  const isCurrentMonth = ref.getFullYear() === year && ref.getMonth() === monthIndex;
  const isFutureMonth =
    year > ref.getFullYear() || (year === ref.getFullYear() && monthIndex > ref.getMonth());
  const elapsedLimit = isFutureMonth ? 0 : isCurrentMonth ? ref.getDate() : daysInMonth;

  let completedCount = 0;
  let scheduledElapsedDays = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, monthIndex, d);
    const key = formatDateKey(date);
    const isPaused = isHabitPausedOnDate(habit, key, pausePeriods, refKey);
    const isPausedUnloggedSalah = isPausedUnloggedSalahDay(
      habit,
      key,
      salahLogs,
      pausePeriods,
      refKey
    );
    const isDone =
      !isPausedUnloggedSalah && isHabitDoneOnDate(habit, key, habitLogs, salahLogs, pausePeriods, refKey);

    if (isDone) {
      completedCount++;
    }
    if (
      d <= elapsedLimit &&
      isScheduledDay(habit.frequency, date.getDay()) &&
      !(isPaused && !isDone) &&
      !isPausedUnloggedSalah
    ) {
      scheduledElapsedDays++;
    }
  }

  const hasCustomTarget =
    typeof habit.targetPerMonth === 'number' &&
    Number.isFinite(habit.targetPerMonth) &&
    habit.targetPerMonth > 0;

  if (hasCustomTarget && habit.targetPerMonth) {
    const targetDays = Math.min(daysInMonth, Math.max(1, Math.round(habit.targetPerMonth)));
    const completionRate = Math.min(100, Math.round((completedCount / targetDays) * 100));
    return { completedCount, totalDays: targetDays, completionRate, isCustomTarget: true };
  }

  const denominator = scheduledElapsedDays > 0 ? scheduledElapsedDays : completedCount;
  const completionRate =
    denominator > 0 ? Math.min(100, Math.round((completedCount / denominator) * 100)) : 0;

  return { completedCount, totalDays: denominator, completionRate, isCustomTarget: false };
}

// Salah daily score: 0 to 5
export function getSalahDailyScore(
  salahLogs: SalahLogs,
  dateKey: string,
  pausePeriods?: readonly PausePeriod[],
  maxOpenDateKey?: string
): {
  completedPrayers: number;
  isPerfect: boolean;
  isExcused: boolean;
} {
  const log = salahLogs[dateKey];
  const pause = getPauseForDate(pausePeriods, dateKey, maxOpenDateKey);

  if (!log) {
    if (pause) {
      return { completedPrayers: 5, isPerfect: true, isExcused: true };
    }
    return { completedPrayers: 0, isPerfect: false, isExcused: false };
  }

  if (!hasLoggedObligatoryPrayer(log) && pause) {
    return { completedPrayers: 5, isPerfect: true, isExcused: true };
  }

  const prayers = OBLIGATORY_PRAYER_KEYS.map(key => log[key]);
  // If all are excused
  const allExcused = prayers.every(p => p === 'excused');
  if (allExcused) {
    return { completedPrayers: 5, isPerfect: true, isExcused: true };
  }

  const completedPrayers = prayers.filter(p => isPrayerCompleted(p)).length;
  return {
    completedPrayers,
    isPerfect: completedPrayers === 5,
    isExcused: false
  };
}

export interface HeatmapDayCell {
  dateKey: string;
  dayOfWeek: number;
  monthIndex: number;
  dayNumber: number;
  completedCount: number;
  totalCount: number;
  rate: number;
  isToday: boolean;
  isFuture: boolean;
}

/**
 * Generates a 52-week (364-day) Sun–Sat heatmap ending on the Saturday of referenceDate's week.
 */
export function getYearlyHeatmapData(
  habits: readonly Habit[],
  habitLogs: HabitLogs,
  salahLogs: SalahLogs,
  pausePeriods?: readonly PausePeriod[],
  referenceDate: Date = new Date()
): HeatmapDayCell[] {
  const activeHabits = habits.filter(h => !h.archived);
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const todayKey = formatDateKey(today);

  // End on Saturday of the current week so columns align cleanly Sun..Sat
  const end = new Date(today);
  end.setDate(end.getDate() + (6 - end.getDay()));

  const start = new Date(end);
  start.setDate(start.getDate() - 52 * 7 + 1);

  const cells: HeatmapDayCell[] = [];
  const cursor = new Date(start);

  while (cursor.getTime() <= end.getTime()) {
    const dateKey = formatDateKey(cursor);
    const dayOfWeek = cursor.getDay();
    const isFuture = cursor.getTime() > today.getTime();

    let completedCount = 0;
    let totalCount = 0;

    if (!isFuture) {
      activeHabits.forEach(habit => {
        const paused = isHabitPausedOnDate(habit, dateKey, pausePeriods, todayKey);
        const pausedUnloggedSalah = isPausedUnloggedSalahDay(
          habit,
          dateKey,
          salahLogs,
          pausePeriods,
          todayKey
        );
        const done =
          !pausedUnloggedSalah &&
          isHabitDoneOnDate(habit, dateKey, habitLogs, salahLogs, pausePeriods, todayKey);

        if (done) {
          completedCount++;
        }
        if (isScheduledDay(habit.frequency, dayOfWeek) && !(paused && !done) && !pausedUnloggedSalah) {
          totalCount++;
        }
      });
    }

    const denom = totalCount > 0 ? totalCount : completedCount;
    const rate = denom > 0 ? Math.min(100, Math.round((completedCount / denom) * 100)) : 0;

    cells.push({
      dateKey,
      dayOfWeek,
      monthIndex: cursor.getMonth(),
      dayNumber: cursor.getDate(),
      completedCount,
      totalCount: denom,
      rate,
      isToday: dateKey === todayKey,
      isFuture
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  return cells;
}

export interface WeekdayRhythmItem {
  dayIndex: number;
  label: string;
  shortLabel: string;
  done: number;
  total: number;
  rate: number;
}

export function getWeekdayRhythm(
  habits: readonly Habit[],
  habitLogs: HabitLogs,
  salahLogs: SalahLogs,
  year: number,
  monthIndex: number,
  pausePeriods?: readonly PausePeriod[],
  referenceDate: Date = new Date()
): WeekdayRhythmItem[] {
  const labels = [
    { label: 'Sunday', shortLabel: 'Sun' },
    { label: 'Monday', shortLabel: 'Mon' },
    { label: 'Tuesday', shortLabel: 'Tue' },
    { label: 'Wednesday', shortLabel: 'Wed' },
    { label: 'Thursday', shortLabel: 'Thu' },
    { label: 'Friday', shortLabel: 'Fri' },
    { label: 'Saturday', shortLabel: 'Sat' }
  ];

  const buckets = labels.map((l, idx) => ({
    dayIndex: idx,
    label: l.label,
    shortLabel: l.shortLabel,
    done: 0,
    total: 0,
    rate: 0
  }));

  const daysInMonth = getDaysInMonth(year, monthIndex);
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const refKey = formatDateKey(ref);
  const isCurrentMonth = ref.getFullYear() === year && ref.getMonth() === monthIndex;
  const isFutureMonth =
    year > ref.getFullYear() || (year === ref.getFullYear() && monthIndex > ref.getMonth());
  const cutoff = isFutureMonth ? 0 : isCurrentMonth ? ref.getDate() : daysInMonth;

  for (let d = 1; d <= cutoff; d++) {
    const date = new Date(year, monthIndex, d);
    const key = formatDateKey(date);
    const dow = date.getDay();

    habits.forEach(h => {
      const paused = isHabitPausedOnDate(h, key, pausePeriods, refKey);
      const pausedUnloggedSalah = isPausedUnloggedSalahDay(
        h,
        key,
        salahLogs,
        pausePeriods,
        refKey
      );
      const done =
        !pausedUnloggedSalah &&
        isHabitDoneOnDate(h, key, habitLogs, salahLogs, pausePeriods, refKey);
      if (done) buckets[dow].done++;
      if (isScheduledDay(h.frequency, dow) && !(paused && !done) && !pausedUnloggedSalah) {
        buckets[dow].total++;
      }
    });
  }

  buckets.forEach(b => {
    const denom = b.total > 0 ? b.total : b.done;
    b.rate = denom > 0 ? Math.min(100, Math.round((b.done / denom) * 100)) : 0;
  });

  return buckets;
}
