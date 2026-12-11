import React, { useMemo } from 'react';
import { Habit, HabitLogs, PausePeriod, SalahLogs, QazaBank } from '../types';
import {
  getHabitMonthlyStats,
  calculateHabitStreak,
  getMonthDaysArray,
  getMonthName,
  getWeekdayRhythm,
  getYearlyHeatmapData,
  isHabitDoneOnDate,
  isHabitPausedOnDate,
  isPausedUnloggedSalahDay,
  isScheduledDay,
  parseDateKey
} from '../utils/dateUtils';
import { getPerPrayerBreakdown } from '../utils/salahUtils';
import { useTodayKey } from '../hooks/useTodayKey';
import { YearlyHeatmap } from './YearlyHeatmap';
import { MonthSwitcher } from './ui/MonthSwitcher';

interface AnalyticsViewProps {
  habits: Habit[];
  habitLogs: HabitLogs;
  salahLogs: SalahLogs;
  qazaBank: QazaBank;
  pausePeriods?: readonly PausePeriod[];
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number, year: number) => void;
  onGoToToday?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  habits,
  habitLogs,
  salahLogs,
  qazaBank,
  pausePeriods,
  selectedMonth,
  selectedYear,
  onMonthChange,
  onGoToToday
}) => {
  const { todayKey, now: todayNow } = useTodayKey();
  const monthDays = getMonthDaysArray(selectedYear, selectedMonth, todayNow);

  const habitStats = habits
    .map(h => {
      const stats = getHabitMonthlyStats(
        h,
        habitLogs,
        salahLogs,
        selectedYear,
        selectedMonth,
        todayNow,
        pausePeriods
      );
      const streak = calculateHabitStreak(h, habitLogs, salahLogs, todayNow, pausePeriods);
      return {
        habit: h,
        ...stats,
        ...streak
      };
    })
    .filter(item => !item.habit.archived || item.completedCount > 0);

  const visibleHabits = habitStats.map(item => item.habit);
  const totalOpportunities = habitStats.reduce((sum, item) => sum + item.totalDays, 0);
  const totalCompletions = habitStats.reduce((sum, item) => sum + item.completedCount, 0);

  const overallConsistency =
    totalOpportunities > 0
      ? Math.min(100, Math.round((totalCompletions / totalOpportunities) * 100))
      : 0;

  const sortedByRate = [...habitStats].sort((a, b) => b.completionRate - a.completionRate);
  const sortedByStreak = [...habitStats].sort((a, b) => b.currentStreak - a.currentStreak);
  const topStreakHabit = sortedByStreak[0];

  const remainingQazaDebt =
    qazaBank.fajr +
    qazaBank.dhuhr +
    qazaBank.asr +
    qazaBank.maghrib +
    qazaBank.isha +
    (qazaBank.witr || 0);

  const recentlyRepaidCount = (qazaBank.history || [])
    .filter(h => h.type === 'repaid')
    .reduce((sum, h) => sum + h.count, 0);

  const weeks: Array<{ label: string; done: number; total: number; rate: number }> = [
    { label: 'Week 1 · Days 1–7', done: 0, total: 0, rate: 0 },
    { label: 'Week 2 · Days 8–14', done: 0, total: 0, rate: 0 },
    { label: 'Week 3 · Days 15–21', done: 0, total: 0, rate: 0 },
    { label: 'Week 4+ · Days 22+', done: 0, total: 0, rate: 0 }
  ];

  monthDays.forEach(day => {
    let weekIndex = 0;
    if (day.dayNumber <= 7) weekIndex = 0;
    else if (day.dayNumber <= 14) weekIndex = 1;
    else if (day.dayNumber <= 21) weekIndex = 2;
    else weekIndex = 3;

    visibleHabits.forEach(h => {
      const paused = isHabitPausedOnDate(h, day.dateKey, pausePeriods, todayKey);
      const pausedUnloggedSalah = isPausedUnloggedSalahDay(
        h,
        day.dateKey,
        salahLogs,
        pausePeriods,
        todayKey
      );
      const done =
        !pausedUnloggedSalah &&
        isHabitDoneOnDate(h, day.dateKey, habitLogs, salahLogs, pausePeriods, todayKey);
      if (done) {
        weeks[weekIndex].done++;
      }
      if (
        day.isPastOrToday &&
        isScheduledDay(h.frequency, day.dayOfWeek) &&
        !(paused && !done) &&
        !pausedUnloggedSalah
      ) {
        weeks[weekIndex].total++;
      }
    });
  });

  weeks.forEach(w => {
    const denom = w.total > 0 ? w.total : w.done;
    w.rate = denom > 0 ? Math.min(100, Math.round((w.done / denom) * 100)) : 0;
  });

  const categoryMap: Record<string, { total: number; done: number }> = {};
  habitStats.forEach(item => {
    if (!categoryMap[item.habit.category]) {
      categoryMap[item.habit.category] = { total: 0, done: 0 };
    }
    categoryMap[item.habit.category].total += item.totalDays;
    categoryMap[item.habit.category].done += item.completedCount;
  });

  const prayerDiagnostics = getPerPrayerBreakdown(salahLogs, selectedYear, selectedMonth, todayNow);
  const loggedPrayers = prayerDiagnostics.filter(p => p.logged > 0);
  const prayerNeedingCare =
    loggedPrayers.length > 0
      ? [...loggedPrayers].sort((a, b) => a.completionRate - b.completionRate)[0]
      : null;

  const weekdayRhythm = getWeekdayRhythm(
    visibleHabits,
    habitLogs,
    salahLogs,
    selectedYear,
    selectedMonth,
    pausePeriods,
    todayNow
  );
  const activeWeekdays = weekdayRhythm.filter(d => d.total > 0);
  const strongestDay =
    activeWeekdays.length > 0
      ? [...activeWeekdays].sort((a, b) => b.rate - a.rate)[0]
      : null;
  const gentlestDay =
    activeWeekdays.length > 1
      ? [...activeWeekdays].sort((a, b) => a.rate - b.rate)[0]
      : null;

  const heatmapCells = useMemo(
    () => getYearlyHeatmapData(habits, habitLogs, salahLogs, pausePeriods, parseDateKey(todayKey)),
    [habits, habitLogs, salahLogs, pausePeriods, todayKey]
  );

  return (
    <div className="space-y-0">
      {/* Top Month Switcher */}
      <div className="pb-6 space-y-4">
        <MonthSwitcher
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onMonthChange={onMonthChange}
        />

        {totalCompletions === 0 && loggedPrayers.length === 0 && (
          <div className="border-t border-rule pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span>
              Your Mudāwamah patterns and 52-week continuity will build here as you record daily
              prayers and habits.
            </span>
            {onGoToToday && (
              <button
                type="button"
                onClick={onGoToToday}
                className="font-medium text-accent hover:underline shrink-0 touch-manipulation"
              >
                Go to Today
              </button>
            )}
          </div>
        )}
      </div>

      {/* Asymmetric Hero Metric Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-y border-rule pt-7">
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-accent font-medium">
                Monthly Mudāwamah
              </span>
              <span className="font-arabic text-sm text-ink-muted leading-none">
                مداومة
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-3 font-mono tabular-nums">
              <span className="text-5xl sm:text-6xl font-light tracking-tighter text-ink leading-none">
                {overallConsistency}%
              </span>
              <span className="font-sans text-sm text-ink-muted">
                in {getMonthName(selectedMonth)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="w-full h-[2px] bg-rule rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-500"
                style={{ width: `${overallConsistency}%` }}
              />
            </div>
            <p className="font-mono text-xs text-ink-muted tabular-nums">
              {totalCompletions} of {totalOpportunities} planned days
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 border-t lg:border-t-0 lg:border-l border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
          <div className="py-4 sm:py-1 sm:px-6 flex flex-col justify-start gap-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Completed
            </span>
            <div>
              <div className="font-mono text-3xl font-normal tracking-tight text-ink tabular-nums">
                {totalCompletions}
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Across {visibleHabits.length} habits
              </p>
            </div>
          </div>

          <div className="py-4 sm:py-1 sm:px-6 flex flex-col justify-start gap-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Top Streak
            </span>
            <div>
              <div className="font-mono text-3xl font-normal tracking-tight text-accent tabular-nums">
                {topStreakHabit?.currentStreak || 0}d
              </div>
              <p className="text-xs text-ink-muted mt-1 truncate">
                {topStreakHabit ? topStreakHabit.habit.name : 'No active streak'}
              </p>
              <p className="font-mono text-[11px] text-ink-faint mt-0.5 tabular-nums">
                best {topStreakHabit?.bestStreak || 0}d
              </p>
            </div>
          </div>

          <div className="py-4 sm:py-1 sm:pl-6 flex flex-col justify-start gap-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Qaza Remaining
            </span>
            <div>
              <div className="font-mono text-3xl font-normal tracking-tight text-ink tabular-nums">
                {remainingQazaDebt}
              </div>
              <p className="text-xs text-ink-muted mt-1">Prayers remaining</p>
              <p className="font-mono text-[11px] text-accent mt-0.5 tabular-nums">
                {recentlyRepaidCount} made up recently
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Salah Consistency (7 cols) & Day-of-Week Rhythm (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-8 border-b border-rule">
        <section className="lg:col-span-7 space-y-4">
          <div>
            <h3 className="text-base font-medium text-ink">
              Salah Consistency
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {prayerNeedingCare && prayerNeedingCare.completionRate < 100
                ? `${prayerNeedingCare.label} needs the most care this month (${prayerNeedingCare.completionRate}%).`
                : loggedPrayers.length > 0
                ? 'All logged prayers are consistent across the day.'
                : `Log daily prayers in ${getMonthName(selectedMonth)} to see patterns.`}
            </p>
          </div>

          <div className="space-y-3 pt-1 font-mono tabular-nums">
            {prayerDiagnostics.map(row => {
              const total = row.logged || 1;
              const jamaahPct = (row.jamaah / total) * 100;
              const onTimePct = (row.onTime / total) * 100;
              const latePct = (row.late / total) * 100;
              const excusedPct = (row.excused / total) * 100;
              const missedPct = (row.missed / total) * 100;

              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <div className="flex items-baseline gap-2.5 font-sans">
                      <span className="font-medium text-ink w-16">{row.label}</span>
                      <span className="font-arabic text-sm text-ink-muted leading-none">
                        {row.arabic}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-medium text-ink">{row.completionRate}%</span>
                      {row.jamaah > 0 && (
                        <span className="text-[11px] text-ink-faint ml-2">
                          {row.jamaahRate}% Jama&apos;ah
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden flex">
                    {row.logged > 0 && (
                      <>
                        {row.jamaah > 0 && (
                          <div
                            title={`Jama'ah: ${row.jamaah}`}
                            className="h-full bg-ink"
                            style={{ width: `${jamaahPct}%` }}
                          />
                        )}
                        {row.onTime > 0 && (
                          <div
                            title={`On Time: ${row.onTime}`}
                            className="h-full bg-accent"
                            style={{ width: `${onTimePct}%` }}
                          />
                        )}
                        {row.late > 0 && (
                          <div
                            title={`Late: ${row.late}`}
                            className="h-full bg-accent/45"
                            style={{ width: `${latePct}%` }}
                          />
                        )}
                        {row.excused > 0 && (
                          <div
                            title={`Excused: ${row.excused}`}
                            className="h-full bg-rule-strong"
                            style={{ width: `${excusedPct}%` }}
                          />
                        )}
                        {row.missed > 0 && (
                          <div
                            title={`Missed: ${row.missed}`}
                            className="h-full bg-missed"
                            style={{ width: `${missedPct}%` }}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3.5 text-[11px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-ink" /> Jama&apos;ah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-accent" /> On Time
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-accent/45" /> Late
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rule-strong" /> Excused
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-missed" /> Missed
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col justify-between gap-4 lg:border-l lg:border-rule lg:pl-10">
          <div>
            <h3 className="text-base font-medium text-ink">
              Day-of-Week Rhythm
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {strongestDay && gentlestDay && strongestDay.dayIndex !== gentlestDay.dayIndex
                ? `Steadiest on ${strongestDay.label}s (${strongestDay.rate}%) · Lightest on ${gentlestDay.label}s (${gentlestDay.rate}%).`
                : `Average completion by weekday in ${getMonthName(selectedMonth)}.`}
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 font-mono tabular-nums">
            {weekdayRhythm.map(item => {
              const isBest = strongestDay?.dayIndex === item.dayIndex && item.rate > 0;
              return (
                <div
                  key={item.shortLabel}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[10px] text-ink-faint">
                    {item.total > 0 ? `${item.rate}%` : '—'}
                  </span>
                  <div className="w-full max-w-[26px] h-24 bg-surface-subtle rounded-sm overflow-hidden flex items-end">
                    <div
                      className={`w-full transition-all duration-500 ${
                        isBest ? 'bg-ink' : 'bg-accent/75'
                      }`}
                      style={{ height: `${item.rate}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-sans text-ink-muted">
                    {item.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 52-Week Mudawamah Heatmap */}
      <YearlyHeatmap cells={heatmapCells} />

      {/* Weekly Rhythm & Category Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 py-8 border-b border-rule">
        <section className="space-y-4">
          <div>
            <h3 className="text-base font-medium text-ink">Weekly Rhythm</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Consistency across each week of {getMonthName(selectedMonth)} {selectedYear}
            </p>
          </div>

          <div className="space-y-3.5 pt-1 font-mono tabular-nums">
            {weeks.map(w => (
              <div key={w.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-sans font-medium text-ink">{w.label}</span>
                  <span className={w.total > 0 ? 'text-ink' : 'text-ink-faint'}>
                    {w.total > 0 ? (
                      <>
                        {w.rate}%{' '}
                        <span className="text-[11px] text-ink-faint">
                          ({w.done}/{w.total})
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
                <div className="w-full h-[3px] bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{ width: `${w.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 lg:border-l lg:border-rule lg:pl-10">
          <div>
            <h3 className="text-base font-medium text-ink">By Category</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Consistency across each area of your daily life
            </p>
          </div>

          <div className="space-y-3.5 pt-1 font-mono tabular-nums">
            {Object.entries(categoryMap).map(([cat, data]) => {
              const rate =
                data.total > 0 ? Math.min(100, Math.round((data.done / data.total) * 100)) : 0;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-sans font-medium text-ink">{cat}</span>
                    <span className="text-ink">{rate}%</span>
                  </div>
                  <div className="w-full h-[3px] bg-surface-subtle rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-500"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Habit Continuity */}
      <section className="pt-8 space-y-4">
        <div>
          <h3 className="text-base font-medium text-ink">
            Habit Continuity
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            From your most consistent habits to those needing care
          </p>
        </div>

        {sortedByRate.length === 0 ? (
          <div className="py-8 text-center text-xs text-ink-faint">
            Add habits to view your monthly continuity.
          </div>
        ) : (
          <div className="divide-y divide-rule border-y border-rule">
            {sortedByRate.map((item, index) => (
              <div
                key={item.habit.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 font-mono text-xs text-ink-faint tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.habit.color }}
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-sm text-ink truncate">
                        {item.habit.name}
                      </h4>
                      {item.habit.archived && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle border border-rule text-ink-faint">
                          Archived
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-ink-faint mt-0.5 font-mono tabular-nums">
                      <span className="font-sans">{item.habit.category}</span>
                      <span>·</span>
                      <span>
                        {item.completedCount}/{item.totalDays}{' '}
                        {item.isCustomTarget ? 'target days' : 'scheduled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 pl-9 sm:pl-0 font-mono tabular-nums">
                  <span className="text-xs text-ink-muted">
                    {item.currentStreak}d streak
                  </span>

                  <div className="w-28 text-right">
                    <div className="text-sm font-medium text-ink">
                      {item.completionRate}%
                    </div>
                    <div className="w-full h-[2px] bg-surface-subtle rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${item.completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
