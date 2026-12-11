import { describe, expect, it } from 'vitest';
import { Habit, HabitLogs, SalahLogs } from '../types';
import {
  calculateHabitStreak,
  getHabitMonthlyStats,
  getMonthWeeks,
  getSalahDailyScore,
  getWeekdayRhythm,
  getYearlyHeatmapData,
  isScheduledDay
} from './dateUtils';

const makeHabit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'quran',
  name: 'Quran Recitation',
  category: 'Spiritual',
  color: '#1F5E4B',
  icon: 'BookOpen',
  frequency: 'daily',
  createdAt: '2026-01-01',
  ...overrides
});

describe('dateUtils', () => {
  it('evaluates scheduled days by habit frequency', () => {
    // 0 = Sun, 1 = Mon ... 6 = Sat
    expect(isScheduledDay('daily', 0)).toBe(true);
    expect(isScheduledDay('weekdays', 1)).toBe(true);
    expect(isScheduledDay('weekdays', 6)).toBe(false);
    expect(isScheduledDay('weekdays', 0)).toBe(false);
    expect(isScheduledDay('weekends', 0)).toBe(true);
    expect(isScheduledDay('weekends', 6)).toBe(true);
    expect(isScheduledDay('weekends', 3)).toBe(false);
  });

  it('preserves streaks over weekends for weekdays-only habits and over skipped days', () => {
    // 2026-12-04 is Friday, 2026-12-05 Sat, 2026-12-06 Sun, 2026-12-07 Mon, 2026-12-08 Tue (skipped), 2026-12-09 Wed
    const habit = makeHabit({ id: 'deep-work', frequency: 'weekdays' });
    const habitLogs: HabitLogs = {
      'deep-work': {
        '2026-12-04': 'done',
        '2026-12-07': 'done',
        '2026-12-08': 'skipped',
        '2026-12-09': 'done'
      }
    };

    const result = calculateHabitStreak(habit, habitLogs, {}, new Date(2026, 11, 9));
    expect(result.currentStreak).toBe(3);
    expect(result.bestStreak).toBe(3);
  });

  it('derives Salah habit streaks and monthly stats directly from salahLogs', () => {
    const salahHabit = makeHabit({ id: 'salah-daily', isSalah: true });
    const fullDay = {
      fajr: 'jamaah' as const,
      dhuhr: 'completed' as const,
      asr: 'late' as const,
      maghrib: 'completed' as const,
      isha: 'excused' as const
    };
    const salahLogs: SalahLogs = {
      '2026-12-01': fullDay,
      '2026-12-02': fullDay,
      '2026-12-03': { ...fullDay, isha: 'missed' }
    };

    expect(getSalahDailyScore(salahLogs, '2026-12-01').isPerfect).toBe(true);
    expect(getSalahDailyScore(salahLogs, '2026-12-03').completedPrayers).toBe(4);

    // Note: habitLogs intentionally empty to prove Salah derives from salahLogs
    const stats = getHabitMonthlyStats(
      salahHabit,
      {},
      salahLogs,
      2026,
      11,
      new Date(2026, 11, 3)
    );
    expect(stats.completedCount).toBe(2);
    expect(stats.totalDays).toBe(3);
    expect(stats.completionRate).toBe(67);
  });

  it('uses targetPerMonth as denominator when configured on a habit', () => {
    const habit = makeHabit({
      id: 'workout',
      frequency: 'flexible',
      targetPerMonth: 12
    });
    const habitLogs: HabitLogs = {
      workout: {
        '2026-12-01': 'done',
        '2026-12-03': 'done',
        '2026-12-05': 'done',
        '2026-12-07': 'done',
        '2026-12-09': 'done',
        '2026-12-11': 'done'
      }
    };

    const stats = getHabitMonthlyStats(
      habit,
      habitLogs,
      {},
      2026,
      11,
      new Date(2026, 11, 11)
    );
    expect(stats.isCustomTarget).toBe(true);
    expect(stats.completedCount).toBe(6);
    expect(stats.totalDays).toBe(12);
    expect(stats.completionRate).toBe(50);
  });

  it('protects Salah and Spiritual habit streaks & rates during a Pause Period', () => {
    const spiritualHabit = makeHabit({ id: 'quran', category: 'Spiritual', frequency: 'daily' });
    const pauses = [
      {
        id: 'p1',
        startDate: '2026-12-03',
        endDate: '2026-12-05',
        reason: 'exemption' as const,
        protectSpiritualHabits: true
      }
    ];
    const habitLogs: HabitLogs = {
      quran: {
        '2026-12-01': 'done',
        '2026-12-02': 'done',
        // Dec 3-5 paused (unlogged)
        '2026-12-06': 'done'
      }
    };

    const streak = calculateHabitStreak(
      spiritualHabit,
      habitLogs,
      {},
      new Date(2026, 11, 6),
      pauses
    );
    expect(streak.currentStreak).toBe(3);

    const stats = getHabitMonthlyStats(
      spiritualHabit,
      habitLogs,
      {},
      2026,
      11,
      new Date(2026, 11, 6),
      pauses
    );
    // 6 elapsed days minus 3 paused days = 3 scheduled days -> 3/3 = 100%
    expect(stats.completedCount).toBe(3);
    expect(stats.totalDays).toBe(3);
    expect(stats.completionRate).toBe(100);

    expect(getSalahDailyScore({}, '2026-12-04', pauses).isExcused).toBe(true);
  });

  it('generates a 364-day (52-week) heatmap and weekday rhythm buckets', () => {
    const habit = makeHabit({ id: 'quran', frequency: 'daily' });
    const logs: HabitLogs = {
      quran: {
        '2026-12-07': 'done' // Monday
      }
    };
    const cells = getYearlyHeatmapData([habit], logs, {}, [], new Date(2026, 11, 11));
    expect(cells).toHaveLength(364);
    expect(cells.some(c => c.dateKey === '2026-12-07' && c.rate === 100)).toBe(true);

    const rhythm = getWeekdayRhythm([habit], logs, {}, 2026, 11, [], new Date(2026, 11, 11));
    expect(rhythm).toHaveLength(7);
    expect(rhythm[1].done).toBe(1); // Monday
  });

  it('partitions months into Sun-Sat calendar weeks with null padding and preserves leap years', () => {
    // December 2026: Dec 1 is Tuesday (dayOfWeek 2), 31 days total, Dec 11 in week index 1
    const decWeeks = getMonthWeeks(2026, 11, new Date(2026, 11, 11));
    expect(decWeeks).toHaveLength(5);
    decWeeks.forEach(w => expect(w.days).toHaveLength(7));
    expect(decWeeks[0].days[0]).toBeNull();
    expect(decWeeks[0].days[1]).toBeNull();
    expect(decWeeks[0].days[2]?.dayNumber).toBe(1);
    expect(decWeeks[0].label).toBe('Dec 1–5');
    expect(decWeeks[1].hasToday).toBe(true);
    expect(decWeeks[1].label).toBe('Dec 6–12');
    const decInMonthCount = decWeeks.flatMap(w => w.days).filter(Boolean).length;
    expect(decInMonthCount).toBe(31);

    // Leap year February 2024: 29 days, starts Thursday (4) -> 5 weeks, trailing days null
    const feb2024 = getMonthWeeks(2024, 1, new Date(2024, 1, 10));
    expect(feb2024.flatMap(w => w.days).filter(Boolean)).toHaveLength(29);
    // Standard February 2026: 28 days, starts Sunday (0) -> exactly 4 weeks
    const feb2026 = getMonthWeeks(2026, 1, new Date(2026, 1, 10));
    expect(feb2026).toHaveLength(4);
    expect(feb2026.flatMap(w => w.days).filter(Boolean)).toHaveLength(28);
  });

  it('preserves Salah streaks without inflating counts when paused log has notes/Nafl only, and respects maxOpenDateKey', () => {
    const salahHabit = makeHabit({ id: 'salah-daily', isSalah: true });
    const pauses = [
      {
        id: 'p-open',
        startDate: '2026-12-03',
        reason: 'exemption' as const,
        protectSpiritualHabits: true
      }
    ];
    const doneDay = {
      fajr: 'completed' as const,
      dhuhr: 'completed' as const,
      asr: 'completed' as const,
      maghrib: 'completed' as const,
      isha: 'completed' as const
    };
    const salahLogs: SalahLogs = {
      '2026-12-01': doneDay,
      '2026-12-02': doneDay,
      '2026-12-03': {
        fajr: 'unlogged',
        dhuhr: 'unlogged',
        asr: 'unlogged',
        maghrib: 'unlogged',
        isha: 'unlogged',
        tahajjud: true,
        notes: 'resting'
      },
      '2026-12-04': doneDay
    };

    const streak = calculateHabitStreak(
      salahHabit,
      {},
      salahLogs,
      new Date(2026, 11, 4),
      pauses
    );
    expect(streak.currentStreak).toBe(3);

    const stats = getHabitMonthlyStats(
      salahHabit,
      {},
      salahLogs,
      2026,
      11,
      new Date(2026, 11, 4),
      pauses
    );
    expect(stats.completedCount).toBe(3);
    expect(stats.totalDays).toBe(3);

    expect(getSalahDailyScore(salahLogs, '2026-12-10', pauses, '2026-12-04').isExcused).toBe(false);
    expect(getSalahDailyScore(salahLogs, '2026-12-04', pauses, '2026-12-04').completedPrayers).toBe(5);
  });
});
