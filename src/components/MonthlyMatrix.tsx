import React, { useId, useRef, useState } from 'react';
import {
  Check, Minus, Edit2, Trash2, Crosshair, Shield,
  ArrowUp, ArrowDown, Archive, RotateCcw, ArrowUpDown, X
} from 'lucide-react';
import {
  Habit,
  HabitCategory,
  HabitLogs,
  PausePeriod,
  SalahLogs,
  HabitCompletionStatus
} from '../types';
import {
  getMonthDaysArray,
  calculateHabitStreak,
  getHabitMonthlyStats,
  getMonthName,
  getSalahDailyScore,
  isHabitDoneOnDate,
  isHabitPausedOnDate,
  isScheduledDay
} from '../utils/dateUtils';
import { OBLIGATORY_PRAYER_KEYS } from '../utils/salahUtils';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { Dialog } from './ui/Dialog';
import { MonthSwitcher } from './ui/MonthSwitcher';

interface MonthlyMatrixProps {
  habits: Habit[];
  archivedHabits: Habit[];
  habitLogs: HabitLogs;
  salahLogs: SalahLogs;
  pausePeriods?: readonly PausePeriod[];
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number, year: number) => void;
  categories: HabitCategory[];
  totalHabitsCount: number;
  filterCategory: string;
  onFilterChange: (category: string) => void;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
  onOpenSalahModal: (dateKey: string) => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
  onArchiveHabit: (habitId: string, archived: boolean) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
}

export const MonthlyMatrix: React.FC<MonthlyMatrixProps> = ({
  habits,
  archivedHabits,
  habitLogs,
  salahLogs,
  pausePeriods,
  selectedMonth,
  selectedYear,
  onMonthChange,
  categories,
  totalHabitsCount,
  filterCategory,
  onFilterChange,
  onToggleHabitDay,
  onOpenSalahModal,
  onEditHabit,
  onDeleteHabit,
  onArchiveHabit,
  onReorderHabit
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const archivedTitleId = useId();
  const [habitPendingDelete, setHabitPendingDelete] = useState<Habit | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [isArchivedOpen, setIsArchivedOpen] = useState(false);
  const monthDays = getMonthDaysArray(selectedYear, selectedMonth);
  const hasTodayInMonth = monthDays.some(d => d.isToday);

  const handleScrollToToday = () => {
    if (scrollContainerRef.current) {
      const todayEl = scrollContainerRef.current.querySelector('[data-is-today="true"]');
      if (todayEl) {
        todayEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  };

  return (
    <>
      <section
        aria-label={`Monthly habit journal for ${getMonthName(selectedMonth)} ${selectedYear}`}
        className="space-y-5"
      >
        {/* Top Contextual Bar on Canvas */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <MonthSwitcher
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              onMonthChange={onMonthChange}
            />

            {/* Category Filter Links */}
            <div className="flex items-center gap-3.5 overflow-x-auto text-xs pb-0.5">
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className={`whitespace-nowrap transition-colors ${
                  filterCategory === 'all'
                    ? 'text-ink font-medium underline underline-offset-4 decoration-accent'
                    : 'text-ink-faint hover:text-ink-muted'
                }`}
              >
                All ({totalHabitsCount})
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onFilterChange(cat)}
                  className={`whitespace-nowrap transition-colors ${
                    filterCategory === cat
                      ? 'text-ink font-medium underline underline-offset-4 decoration-accent'
                      : 'text-ink-faint hover:text-ink-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="hidden sm:flex items-center gap-3 mr-2 text-[11px] text-ink-faint">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-accent" /> Done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-ink" /> Jama&apos;ah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-tone" /> Skipped
              </span>
            </div>

            {habits.length > 1 && (
              <button
                type="button"
                aria-pressed={isReordering}
                onClick={() => setIsReordering(prev => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                  isReordering
                    ? 'bg-ink text-canvas border-ink'
                    : 'border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{isReordering ? 'Done' : 'Reorder'}</span>
              </button>
            )}

            {archivedHabits.length > 0 && (
              <button
                type="button"
                onClick={() => setIsArchivedOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-xs font-medium transition-colors tabular-nums"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archived ({archivedHabits.length})</span>
              </button>
            )}

            {hasTodayInMonth && (
              <button
                type="button"
                onClick={handleScrollToToday}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-xs font-medium transition-colors"
              >
                <Crosshair className="w-3.5 h-3.5 text-accent" />
                <span>Jump to today</span>
              </button>
            )}
          </div>
        </div>

        {habits.length === 0 ? (
          <div
            role="status"
            className="border-y border-rule py-14 text-center space-y-3"
          >
            <h3 className="text-base font-medium text-ink">
              No active habits in this view
            </h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              Switch the category filter, add a new habit, or restore an archived habit.
            </p>
            {archivedHabits.length > 0 && (
              <button
                type="button"
                onClick={() => setIsArchivedOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink text-xs font-medium transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>View Archived ({archivedHabits.length})</span>
              </button>
            )}
          </div>
        ) : (
          /* Card-Free Hairline Matrix Table */
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto overflow-y-visible relative select-none border-y border-rule"
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-rule bg-canvas sticky top-0 z-30">
                  <th className="px-3 py-3 sticky left-0 z-40 bg-canvas/95 backdrop-blur-xs min-w-[220px] max-w-[260px] border-r border-rule font-mono text-[10px] font-medium uppercase tracking-wider text-ink-faint">
                    Habit
                  </th>

                  {monthDays.map(day => (
                    <th
                      key={day.dateKey}
                      data-is-today={day.isToday}
                      className={`px-1 py-2.5 text-center min-w-[32px] sm:min-w-[36px] border-l border-rule/60 transition-colors font-mono tabular-nums ${
                        day.isToday
                          ? 'bg-accent-soft/65 text-accent border-t-2 border-t-accent'
                          : day.isWeekend
                          ? 'bg-surface-subtle/60 text-ink-faint'
                          : 'text-ink-faint'
                      }`}
                    >
                      <div className="text-[9px] font-normal leading-tight uppercase">
                        {day.dayNameShort}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          day.isToday ? 'font-semibold text-accent' : 'font-medium text-ink-muted'
                        }`}
                      >
                        {day.dayNumber}
                      </div>
                    </th>
                  ))}

                  <th className="px-3 py-3 text-center min-w-[78px] font-mono text-[10px] font-medium uppercase tracking-wider text-ink-faint border-l border-rule">
                    Month
                  </th>
                  <th className="px-3 py-3 text-center min-w-[72px] font-mono text-[10px] font-medium uppercase tracking-wider text-ink-faint border-l border-rule">
                    Streak
                  </th>
                  <th className="px-2 py-3 text-center min-w-[56px] font-mono text-[10px] font-medium uppercase tracking-wider text-ink-faint border-l border-rule">
                    Edit
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-rule/80">
                {habits.map((habit, habitIndex) => {
                  const streak = calculateHabitStreak(habit, habitLogs, salahLogs, undefined, pausePeriods);
                  const stats = getHabitMonthlyStats(
                    habit,
                    habitLogs,
                    salahLogs,
                    selectedYear,
                    selectedMonth,
                    undefined,
                    pausePeriods
                  );

                  return (
                    <tr
                      key={habit.id}
                      className="hover:bg-surface-hover/35 transition-colors group"
                    >
                      {/* Sticky Left Routine Column */}
                      <td className="px-3 py-2.5 sticky left-0 z-20 bg-canvas/95 backdrop-blur-xs group-hover:bg-surface-subtle/95 border-r border-rule transition-colors">
                        <div className="flex items-center gap-2.5">
                          {isReordering && (
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button
                                type="button"
                                disabled={habitIndex === 0}
                                onClick={() => onReorderHabit(habit.id, 'up')}
                                aria-label={`Move ${habit.name} up`}
                                className="p-0.5 rounded border border-rule bg-surface hover:border-accent hover:text-accent disabled:opacity-30 transition-colors"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={habitIndex === habits.length - 1}
                                onClick={() => onReorderHabit(habit.id, 'down')}
                                aria-label={`Move ${habit.name} down`}
                                className="p-0.5 rounded border border-rule bg-surface hover:border-accent hover:text-accent disabled:opacity-30 transition-colors"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}

                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: habit.color }}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-ink truncate text-[13px]">
                              {habit.name}
                            </div>
                            <div className="text-[10px] text-ink-faint mt-0.5 capitalize">
                              {habit.category} ·{' '}
                              {habit.isSalah
                                ? '5 daily prayers'
                                : stats.isCustomTarget
                                ? `${stats.totalDays}d/mo goal`
                                : habit.frequency}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Days Matrix Cells */}
                      {monthDays.map(day => {
                        const status: HabitCompletionStatus =
                          habitLogs[habit.id]?.[day.dateKey] || 'none';
                        const isToday = day.isToday;
                        const isScheduled = isScheduledDay(habit.frequency, day.dayOfWeek);
                        const isPaused = isHabitPausedOnDate(habit, day.dateKey, pausePeriods);

                        const salahScore = habit.isSalah
                          ? getSalahDailyScore(salahLogs, day.dateKey, pausePeriods)
                          : null;
                        const daySalahLog = habit.isSalah ? salahLogs[day.dateKey] : undefined;
                        const isAllJamaah =
                          Boolean(daySalahLog) &&
                          OBLIGATORY_PRAYER_KEYS.every(k => daySalahLog?.[k] === 'jamaah');

                        return (
                          <td
                            key={day.dateKey}
                            className={`p-1 text-center border-l border-rule/50 ${
                              isToday
                                ? 'bg-accent-soft/30'
                                : day.isWeekend
                                ? 'bg-surface-subtle/35'
                                : ''
                            }`}
                          >
                            {habit.isSalah && salahScore ? (
                              <button
                                type="button"
                                onClick={() => onOpenSalahModal(day.dateKey)}
                                aria-label={`Salah log for ${day.dateKey}: ${
                                  salahScore.isExcused
                                    ? 'Excused'
                                    : `${salahScore.completedPrayers} of 5 prayers`
                                }`}
                                title={`Salah log for ${day.dateKey} (${
                                  salahScore.isExcused
                                    ? 'Excused / Paused'
                                    : `${salahScore.completedPrayers}/5${
                                        isAllJamaah ? " · All Jama'ah" : ''
                                      }`
                                })`}
                                className={`w-7 h-7 rounded-md mx-auto flex items-center justify-center transition-all active:scale-95 font-mono tabular-nums ${
                                  salahScore.isExcused
                                    ? 'bg-tone text-tone-ink'
                                    : isAllJamaah
                                    ? 'bg-ink text-canvas'
                                    : salahScore.completedPrayers === 5
                                    ? 'bg-accent text-accent-ink'
                                    : salahScore.completedPrayers > 0
                                    ? 'bg-accent-soft text-accent border border-accent/25 hover:border-accent/60'
                                    : 'bg-surface-subtle/70 text-ink-faint hover:bg-surface-hover'
                                } ${isToday ? 'ring-1 ring-accent ring-offset-1 ring-offset-canvas' : ''}`}
                              >
                                {salahScore.isExcused ? (
                                  <Shield className="w-3 h-3" />
                                ) : salahScore.completedPrayers === 5 ? (
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                ) : (
                                  <span className="text-[10px] font-medium">
                                    {salahScore.completedPrayers}/5
                                  </span>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onToggleHabitDay(habit.id, day.dateKey)}
                                aria-label={`${habit.name} on ${day.dateKey}: ${
                                  status === 'none' && isPaused ? 'paused' : status
                                }`}
                                title={`${habit.name} on ${day.dateKey}: ${
                                  status === 'none' && isPaused ? 'paused / protected' : status
                                }`}
                                className={`w-7 h-7 rounded-md mx-auto flex items-center justify-center transition-all active:scale-95 ${
                                  status === 'done'
                                    ? 'bg-accent text-accent-ink'
                                    : status === 'skipped'
                                    ? 'bg-tone text-tone-ink'
                                    : isPaused
                                    ? 'bg-tone/75 text-tone-ink'
                                    : isScheduled
                                    ? 'bg-surface-subtle/60 hover:bg-surface-hover text-ink-faint'
                                    : 'bg-transparent hover:bg-surface-subtle/60 text-rule-strong'
                                } ${isToday ? 'ring-1 ring-accent ring-offset-1 ring-offset-canvas' : ''}`}
                              >
                                {status === 'done' ? (
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                ) : status === 'skipped' ? (
                                  <Minus className="w-3 h-3 stroke-[2.25]" />
                                ) : isPaused ? (
                                  <Shield className="w-3 h-3" />
                                ) : (
                                  <span
                                    className={`w-1 h-1 rounded-full block ${
                                      isScheduled ? 'bg-rule-strong' : 'bg-rule'
                                    }`}
                                  />
                                )}
                              </button>
                            )}
                          </td>
                        );
                      })}

                      {/* Month Completion Column */}
                      <td className="px-3 py-2 text-center border-l border-rule/80 font-mono tabular-nums">
                        <div className="flex flex-col items-center">
                          <span className="text-[11px] font-medium text-ink">
                            {stats.completedCount}
                            <span className="text-ink-faint font-normal">/{stats.totalDays}</span>
                          </span>
                          <div className="w-11 h-[2px] bg-rule rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-accent transition-all duration-300"
                              style={{ width: `${stats.completionRate}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-ink-faint mt-0.5">
                            {stats.completionRate}%
                          </span>
                        </div>
                      </td>

                      {/* Streak Column */}
                      <td className="px-3 py-2 text-center border-l border-rule/80 font-mono tabular-nums">
                        <div
                          className={`text-xs font-medium ${
                            streak.currentStreak > 0 ? 'text-ink' : 'text-ink-faint'
                          }`}
                        >
                          {streak.currentStreak}d
                        </div>
                        <div className="text-[10px] text-ink-faint mt-0.5">
                          best {streak.bestStreak}d
                        </div>
                      </td>

                      {/* Actions Column */}
                      <td className="px-2 py-2 text-center border-l border-rule/80">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onEditHabit(habit)}
                            aria-label={`Edit ${habit.name}`}
                            title="Edit Habit"
                            className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-hover transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {!habit.isSalah && (
                            <button
                              type="button"
                              onClick={() => setHabitPendingDelete(habit)}
                              aria-label={`Delete ${habit.name}`}
                              title="Delete Habit"
                              className="p-1.5 rounded-md text-ink-faint hover:text-missed hover:bg-missed-soft transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Daily Completion Summary Footer */}
              <tfoot>
                <tr className="bg-surface-subtle/50 border-t border-rule font-mono tabular-nums">
                  <td className="px-3 py-2.5 sticky left-0 z-30 bg-canvas border-r border-rule font-medium text-ink-faint text-[10px] uppercase tracking-wider">
                    Daily Rhythm
                  </td>

                  {monthDays.map(day => {
                    const doneCount = habits.filter(h =>
                      isHabitDoneOnDate(h, day.dateKey, habitLogs, salahLogs, pausePeriods)
                    ).length;

                    const rate =
                      habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;
                    const rateClass =
                      rate >= 80
                        ? 'text-accent font-medium'
                        : rate >= 50
                        ? 'text-ink-muted'
                        : 'text-ink-faint';

                    return (
                      <td
                        key={day.dateKey}
                        className={`px-1 py-2 text-center border-l border-rule/60 text-[10px] ${
                          day.isToday ? 'bg-accent-soft/35' : ''
                        }`}
                      >
                        <span className={rateClass}>{rate}%</span>
                        <div className="w-4 h-[2px] bg-rule rounded-full mx-auto mt-1 overflow-hidden">
                          <div
                            className="h-full bg-accent"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </td>
                    );
                  })}

                  <td
                    colSpan={3}
                    className="px-3 py-2 text-center font-sans text-ink-faint text-[11px] border-l border-rule"
                  >
                    Daily completion across visible habits
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(habitPendingDelete)}
        title={`Delete "${habitPendingDelete?.name ?? ''}"?`}
        description="This removes the habit and its logged history from your journal. To preserve history instead, use Archive in Edit Habit."
        confirmLabel="Delete Habit"
        tone="danger"
        onConfirm={() => {
          if (habitPendingDelete) {
            onDeleteHabit(habitPendingDelete.id);
          }
        }}
        onCancel={() => setHabitPendingDelete(null)}
      />

      <Dialog
        isOpen={isArchivedOpen}
        onClose={() => setIsArchivedOpen(false)}
        labelledBy={archivedTitleId}
        maxWidthClass="max-w-lg"
      >
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-3">
          <div>
            <h3 id={archivedTitleId} className="text-base font-medium text-ink">
              Archived Habits
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Archived habits stay hidden while keeping their history intact.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsArchivedOpen(false)}
            aria-label="Close archived habits"
            className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-subtle transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto divide-y divide-rule">
          {archivedHabits.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-faint">No archived habits.</p>
          ) : (
            archivedHabits.map(habit => (
              <div
                key={habit.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: habit.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink truncate">{habit.name}</div>
                    <div className="text-[11px] text-ink-faint">{habit.category}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onArchiveHabit(habit.id, false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-accent-soft hover:bg-accent hover:text-accent-ink text-accent text-xs font-medium transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHabitPendingDelete(habit)}
                    aria-label={`Delete ${habit.name}`}
                    className="p-1.5 rounded-md text-ink-faint hover:text-missed hover:bg-missed-soft transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Dialog>
    </>
  );
};
