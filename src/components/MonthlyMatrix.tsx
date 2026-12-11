import React, { useId, useRef, useState } from 'react';
import {
  Check, Minus, Edit2, Trash2, Crosshair, Shield,
  ArrowUp, ArrowDown, Archive, RotateCcw, ArrowUpDown, X,
  ChevronLeft, ChevronRight, Plus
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
  MonthDayItem,
  getMonthDaysArray,
  getMonthWeeks,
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
  onOpenNewHabitModal?: () => void;
}

interface HabitDayCellButtonProps {
  habit: Habit;
  day: MonthDayItem;
  status: HabitCompletionStatus;
  isScheduled: boolean;
  isPaused: boolean;
  salahScore: ReturnType<typeof getSalahDailyScore> | null;
  isAllJamaah: boolean;
  sizeClass: string;
  dayNumberLabel?: number;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
  onOpenSalahModal: (dateKey: string) => void;
}

const WEEKDAY_INITIALS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

const HabitDayCellButton: React.FC<HabitDayCellButtonProps> = ({
  habit,
  day,
  status,
  isScheduled,
  isPaused,
  salahScore,
  isAllJamaah,
  sizeClass,
  dayNumberLabel,
  onToggleHabitDay,
  onOpenSalahModal
}) => {
  const showDateNumber = dayNumberLabel !== undefined;
  const todayRing = day.isToday ? 'ring-1 ring-accent ring-offset-1 ring-offset-canvas' : '';

  if (habit.isSalah && salahScore) {
    const labelText = `Salah log for ${day.dateKey}: ${
      salahScore.isExcused ? 'Excused' : `${salahScore.completedPrayers} of 5 prayers`
    }`;
    const titleText = `Salah log for ${day.dateKey} (${
      salahScore.isExcused
        ? 'Excused / Paused'
        : `${salahScore.completedPrayers}/5${isAllJamaah ? " · All Jama'ah" : ''}`
    })`;

    const toneClass = salahScore.isExcused
      ? 'bg-tone text-tone-ink'
      : isAllJamaah
      ? 'bg-ink text-canvas'
      : salahScore.completedPrayers === 5
      ? 'bg-accent text-accent-ink'
      : salahScore.completedPrayers > 0
      ? 'bg-accent-soft text-accent border border-accent/30 hover:border-accent/60'
      : 'bg-surface-subtle/75 text-ink-faint hover:bg-surface-hover';

    return (
      <button
        type="button"
        onClick={() => onOpenSalahModal(day.dateKey)}
        aria-label={labelText}
        title={titleText}
        className={`${sizeClass} touch-manipulation rounded-md mx-auto flex flex-col items-center justify-center transition-all active:scale-95 font-mono tabular-nums ${toneClass} ${todayRing}`}
      >
        {showDateNumber ? (
          <>
            <span className="text-[11px] font-medium leading-none">{dayNumberLabel}</span>
            {salahScore.isExcused ? (
              <Shield className="w-2.5 h-2.5 mt-0.5 opacity-85" />
            ) : salahScore.completedPrayers > 0 ? (
              <span className="text-[9px] leading-none mt-0.5 opacity-85">
                {salahScore.completedPrayers}/5
              </span>
            ) : null}
          </>
        ) : salahScore.isExcused ? (
          <Shield className="w-3.5 h-3.5" />
        ) : salahScore.completedPrayers === 5 ? (
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
        ) : (
          <span className="text-[10px] font-medium">{salahScore.completedPrayers}/5</span>
        )}
      </button>
    );
  }

  const habitStateLabel = status === 'none' && isPaused ? 'paused' : status;
  const toneClass =
    status === 'done'
      ? 'bg-accent text-accent-ink'
      : status === 'skipped'
      ? 'bg-tone text-tone-ink'
      : isPaused
      ? 'bg-tone/75 text-tone-ink'
      : isScheduled
      ? 'bg-surface-subtle/75 hover:bg-surface-hover text-ink-faint'
      : 'bg-transparent border border-rule/60 hover:bg-surface-subtle/60 text-ink-faint';

  return (
    <button
      type="button"
      onClick={() => onToggleHabitDay(habit.id, day.dateKey)}
      aria-label={`${habit.name} on ${day.dateKey}: ${habitStateLabel}`}
      title={`${habit.name} on ${day.dateKey}: ${
        status === 'none' && isPaused ? 'paused / protected' : status
      }`}
      className={`${sizeClass} touch-manipulation rounded-md mx-auto flex items-center justify-center transition-all active:scale-95 font-mono tabular-nums ${toneClass} ${todayRing}`}
    >
      {showDateNumber ? (
        <span className="text-[11px] font-medium leading-none flex items-center gap-0.5">
          <span>{dayNumberLabel}</span>
          {status === 'skipped' && <Minus className="w-2.5 h-2.5 stroke-[2.5]" />}
          {status === 'none' && isPaused && <Shield className="w-2.5 h-2.5" />}
        </span>
      ) : status === 'done' ? (
        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
      ) : status === 'skipped' ? (
        <Minus className="w-3 h-3 stroke-[2.25]" />
      ) : isPaused ? (
        <Shield className="w-3.5 h-3.5" />
      ) : (
        <span
          className={`w-1.5 h-1.5 rounded-full block ${
            isScheduled ? 'bg-rule-strong' : 'bg-rule'
          }`}
        />
      )}
    </button>
  );
};

interface MobileHabitHeaderProps {
  habit: Habit;
  habitIndex: number;
  habitsCount: number;
  isReordering: boolean;
  stats: ReturnType<typeof getHabitMonthlyStats>;
  currentStreak: number;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

const MobileHabitHeader: React.FC<MobileHabitHeaderProps> = ({
  habit,
  habitIndex,
  habitsCount,
  isReordering,
  stats,
  currentStreak,
  onReorderHabit,
  onEditHabit,
  onRequestDelete
}) => (
  <div className="flex items-start justify-between gap-3">
    <div className="flex items-start gap-2.5 min-w-0 flex-1">
      {isReordering && (
        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <button
            type="button"
            disabled={habitIndex === 0}
            onClick={() => onReorderHabit(habit.id, 'up')}
            aria-label={`Move ${habit.name} up`}
            className="w-8 h-8 rounded border border-rule bg-surface flex items-center justify-center hover:border-accent hover:text-accent disabled:opacity-30 touch-manipulation transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={habitIndex === habitsCount - 1}
            onClick={() => onReorderHabit(habit.id, 'down')}
            aria-label={`Move ${habit.name} down`}
            className="w-8 h-8 rounded border border-rule bg-surface flex items-center justify-center hover:border-accent hover:text-accent disabled:opacity-30 touch-manipulation transition-colors"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full shrink-0 mt-1.5"
        style={{ backgroundColor: habit.color }}
      />

      <div className="min-w-0 flex-1">
        <h3 className="text-[14px] font-medium text-ink leading-snug break-words">
          {habit.name}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-faint mt-1 font-mono tabular-nums">
          <span className="font-sans capitalize">{habit.category}</span>
          <span>·</span>
          <span>
            {stats.completedCount}/{stats.totalDays} ({stats.completionRate}%)
          </span>
          <span>·</span>
          <span className={currentStreak > 0 ? 'text-accent' : ''}>
            {currentStreak}d streak
          </span>
        </div>
      </div>
    </div>

    <div className="flex items-center gap-0.5 shrink-0">
      <button
        type="button"
        onClick={() => onEditHabit(habit)}
        aria-label={`Edit ${habit.name}`}
        className="w-9 h-9 rounded-md flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-hover touch-manipulation transition-colors"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>
      {!habit.isSalah && (
        <button
          type="button"
          onClick={() => onRequestDelete(habit)}
          aria-label={`Delete ${habit.name}`}
          className="w-9 h-9 rounded-md flex items-center justify-center text-ink-faint hover:text-missed hover:bg-missed-soft touch-manipulation transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  </div>
);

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
  onReorderHabit,
  onOpenNewHabitModal
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const stickyColRef = useRef<HTMLTableCellElement>(null);
  const archivedTitleId = useId();

  const [habitPendingDelete, setHabitPendingDelete] = useState<Habit | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [isArchivedOpen, setIsArchivedOpen] = useState(false);
  const [mobileLayout, setMobileLayout] = useState<'week' | 'month'>('week');
  const [selectedWeekState, setSelectedWeekState] = useState<{
    monthKey: string;
    index: number;
  } | null>(null);

  const monthDays = getMonthDaysArray(selectedYear, selectedMonth);
  const weeks = getMonthWeeks(selectedYear, selectedMonth);
  const hasTodayInMonth = monthDays.some(d => d.isToday);

  const monthKey = `${selectedYear}-${selectedMonth}`;
  const todayWeekIndex = weeks.findIndex(w => w.hasToday);
  const defaultWeekIndex = todayWeekIndex >= 0 ? todayWeekIndex : 0;
  const rawWeekIndex =
    selectedWeekState?.monthKey === monthKey ? selectedWeekState.index : defaultWeekIndex;
  const activeWeekIndex = Math.max(0, Math.min(weeks.length - 1, rawWeekIndex));
  const activeWeek = weeks[activeWeekIndex];

  const handleSelectWeek = (index: number) => {
    const clamped = Math.max(0, Math.min(weeks.length - 1, index));
    setSelectedWeekState({ monthKey, index: clamped });
  };

  const handleScrollToToday = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const todayEl = container.querySelector<HTMLElement>('[data-is-today="true"]');
    if (!todayEl) return;

    const stickyWidth = stickyColRef.current?.offsetWidth ?? 200;
    const visibleWidth = Math.max(120, container.clientWidth - stickyWidth);
    const targetLeft = Math.max(
      0,
      todayEl.offsetLeft - stickyWidth - visibleWidth / 2 + todayEl.offsetWidth / 2
    );
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  const getCellMeta = (habit: Habit, day: MonthDayItem) => {
    const status: HabitCompletionStatus = habitLogs[habit.id]?.[day.dateKey] || 'none';
    const isScheduled = isScheduledDay(habit.frequency, day.dayOfWeek);
    const isPaused = isHabitPausedOnDate(habit, day.dateKey, pausePeriods);
    const salahScore = habit.isSalah
      ? getSalahDailyScore(salahLogs, day.dateKey, pausePeriods)
      : null;
    const daySalahLog = habit.isSalah ? salahLogs[day.dateKey] : undefined;
    const isAllJamaah =
      Boolean(daySalahLog) &&
      OBLIGATORY_PRAYER_KEYS.every(k => daySalahLog?.[k] === 'jamaah');

    return { status, isScheduled, isPaused, salahScore, isAllJamaah };
  };

  return (
    <>
      <section
        aria-label={`Monthly habit journal for ${getMonthName(selectedMonth)} ${selectedYear}`}
        className="space-y-4 sm:space-y-5"
      >
        {/* Top Contextual Bar on Canvas */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <MonthSwitcher
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              onMonthChange={onMonthChange}
            />

            {/* Category Filter Links (only when multiple categories exist) */}
            {categories.length > 1 && (
              <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar text-xs pb-0.5">
                <button
                  type="button"
                  onClick={() => onFilterChange('all')}
                  className={`whitespace-nowrap touch-manipulation transition-colors ${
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
                    className={`whitespace-nowrap touch-manipulation transition-colors ${
                      filterCategory === cat
                        ? 'text-ink font-medium underline underline-offset-4 decoration-accent'
                        : 'text-ink-faint hover:text-ink-muted'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 text-xs">
            {/* Desktop Legend */}
            <div className="hidden md:flex items-center gap-3 mr-2 text-[11px] text-ink-faint">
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

            {/* Mobile Week / Month Switcher */}
            <div
              role="group"
              aria-label="Mobile journal view"
              className="md:hidden inline-flex items-center p-0.5 rounded-lg bg-surface-subtle border border-rule"
            >
              <button
                type="button"
                aria-pressed={mobileLayout === 'week'}
                onClick={() => setMobileLayout('week')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium touch-manipulation transition-colors ${
                  mobileLayout === 'week'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Week
              </button>
              <button
                type="button"
                aria-pressed={mobileLayout === 'month'}
                onClick={() => setMobileLayout('month')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium touch-manipulation transition-colors ${
                  mobileLayout === 'month'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Month
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {habits.length > 1 && (
                <button
                  type="button"
                  aria-pressed={isReordering}
                  onClick={() => setIsReordering(prev => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium touch-manipulation transition-colors ${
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-xs font-medium touch-manipulation transition-colors tabular-nums"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Archived ({archivedHabits.length})</span>
                </button>
              )}

              {hasTodayInMonth && (
                <button
                  type="button"
                  onClick={handleScrollToToday}
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-xs font-medium transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5 text-accent" />
                  <span>Jump to today</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Status Legend */}
        {habits.length > 0 && (
          <div className="md:hidden flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-accent" /> Done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-ink" /> Jama&apos;ah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-tone" /> Skipped / Paused
            </span>
          </div>
        )}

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
          <>
            {/* ==============================================================
                MOBILE VIEW (< md): Overlap-Free Week & Month Layouts
                ============================================================== */}
            <div className="md:hidden space-y-4">
              {mobileLayout === 'week' && activeWeek && (
                <>
                  {/* Week Switcher */}
                  <div className="border-y border-rule py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={activeWeekIndex === 0}
                      onClick={() => handleSelectWeek(activeWeekIndex - 1)}
                      aria-label="Previous week"
                      className="min-w-[40px] min-h-[40px] rounded-md flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover disabled:opacity-30 touch-manipulation transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <span className="font-medium text-ink">
                        Week {activeWeekIndex + 1} · {activeWeek.label}
                      </span>
                      {todayWeekIndex >= 0 && activeWeekIndex !== todayWeekIndex && (
                        <button
                          type="button"
                          onClick={() => handleSelectWeek(todayWeekIndex)}
                          className="px-2 py-0.5 rounded bg-accent-soft text-accent font-sans text-[11px] font-medium touch-manipulation"
                        >
                          Today
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={activeWeekIndex >= weeks.length - 1}
                      onClick={() => handleSelectWeek(activeWeekIndex + 1)}
                      aria-label="Next week"
                      className="min-w-[40px] min-h-[40px] rounded-md flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover disabled:opacity-30 touch-manipulation transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mobile Week Habit Rows */}
                  <div className="divide-y divide-rule border-b border-rule">
                    {habits.map((habit, habitIndex) => {
                      const streak = calculateHabitStreak(
                        habit,
                        habitLogs,
                        salahLogs,
                        undefined,
                        pausePeriods
                      );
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
                        <article key={habit.id} className="py-4 first:pt-2 space-y-3">
                          <MobileHabitHeader
                            habit={habit}
                            habitIndex={habitIndex}
                            habitsCount={habits.length}
                            isReordering={isReordering}
                            stats={stats}
                            currentStreak={streak.currentStreak}
                            onReorderHabit={onReorderHabit}
                            onEditHabit={onEditHabit}
                            onRequestDelete={setHabitPendingDelete}
                          />

                          {/* 7-Day Tactile Row */}
                          <div className="grid grid-cols-7 gap-1.5">
                            {activeWeek.days.map((day, slotIdx) => {
                              if (!day) {
                                return (
                                  <div
                                    key={`empty-${slotIdx}`}
                                    aria-hidden="true"
                                    className="flex flex-col items-center gap-1"
                                  >
                                    <span className="font-mono text-[9px] text-ink-faint/40 uppercase">
                                      {WEEKDAY_INITIALS[slotIdx]}
                                    </span>
                                    <div className="w-full min-h-[44px] rounded-md border border-dashed border-rule/45 bg-transparent" />
                                  </div>
                                );
                              }

                              const meta = getCellMeta(habit, day);
                              return (
                                <div
                                  key={day.dateKey}
                                  className="flex flex-col items-center gap-1"
                                >
                                  <span
                                    className={`font-mono text-[10px] leading-none tabular-nums ${
                                      day.isToday ? 'text-accent font-semibold' : 'text-ink-faint'
                                    }`}
                                  >
                                    <span className="block text-[9px] uppercase text-center">
                                      {day.dayNameShort}
                                    </span>
                                    <span className="block text-center mt-0.5">
                                      {day.dayNumber}
                                    </span>
                                  </span>

                                  <HabitDayCellButton
                                    habit={habit}
                                    day={day}
                                    status={meta.status}
                                    isScheduled={meta.isScheduled}
                                    isPaused={meta.isPaused}
                                    salahScore={meta.salahScore}
                                    isAllJamaah={meta.isAllJamaah}
                                    sizeClass="w-full min-h-[44px]"
                                    onToggleHabitDay={onToggleHabitDay}
                                    onOpenSalahModal={onOpenSalahModal}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Mobile Aligned Weekly Rhythm Summary */}
                  <div className="pt-1 space-y-2">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Daily Rhythm · {activeWeek.label}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 font-mono tabular-nums">
                      {activeWeek.days.map((day, idx) => {
                        if (!day) {
                          return (
                            <div
                              key={`summary-empty-${idx}`}
                              className="text-center py-1 text-[10px] text-ink-faint/40"
                            >
                              —
                            </div>
                          );
                        }
                        const doneCount = habits.filter(h =>
                          isHabitDoneOnDate(h, day.dateKey, habitLogs, salahLogs, pausePeriods)
                        ).length;
                        const rate =
                          habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

                        return (
                          <div
                            key={day.dateKey}
                            className={`text-center py-1.5 rounded ${
                              day.isToday ? 'bg-accent-soft/45' : ''
                            }`}
                          >
                            <span
                              className={`text-[10px] ${
                                rate >= 80
                                  ? 'text-accent font-medium'
                                  : rate >= 50
                                  ? 'text-ink-muted'
                                  : 'text-ink-faint'
                              }`}
                            >
                              {rate}%
                            </span>
                            <div className="w-6 h-[2px] bg-rule rounded-full mx-auto mt-1 overflow-hidden">
                              <div className="h-full bg-accent" style={{ width: `${rate}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {mobileLayout === 'month' && (
                <div className="divide-y divide-rule border-y border-rule">
                  {habits.map((habit, habitIndex) => {
                    const streak = calculateHabitStreak(
                      habit,
                      habitLogs,
                      salahLogs,
                      undefined,
                      pausePeriods
                    );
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
                      <article key={habit.id} className="py-4 space-y-3">
                        <MobileHabitHeader
                          habit={habit}
                          habitIndex={habitIndex}
                          habitsCount={habits.length}
                          isReordering={isReordering}
                          stats={stats}
                          currentStreak={streak.currentStreak}
                          onReorderHabit={onReorderHabit}
                          onEditHabit={onEditHabit}
                          onRequestDelete={setHabitPendingDelete}
                        />

                        {/* Full-Month 7-Column Calendar Grid */}
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[9px] uppercase text-ink-faint">
                            {WEEKDAY_INITIALS.map(dayLabel => (
                              <span key={dayLabel}>{dayLabel}</span>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-1.5">
                            {weeks.flatMap(week =>
                              week.days.map((day, idx) => {
                                if (!day) {
                                  return (
                                    <div
                                      key={`${habit.id}-empty-${week.weekIndex}-${idx}`}
                                      aria-hidden="true"
                                      className="w-full min-h-[40px]"
                                    />
                                  );
                                }
                                const meta = getCellMeta(habit, day);
                                return (
                                  <HabitDayCellButton
                                    key={day.dateKey}
                                    habit={habit}
                                    day={day}
                                    status={meta.status}
                                    isScheduled={meta.isScheduled}
                                    isPaused={meta.isPaused}
                                    salahScore={meta.salahScore}
                                    isAllJamaah={meta.isAllJamaah}
                                    sizeClass="w-full min-h-[40px]"
                                    dayNumberLabel={day.dayNumber}
                                    onToggleHabitDay={onToggleHabitDay}
                                    onOpenSalahModal={onOpenSalahModal}
                                  />
                                );
                              })
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ==============================================================
                TABLET & DESKTOP VIEW (>= md): Hardened Hairline Matrix Table
                ============================================================== */}
            <div
              ref={scrollContainerRef}
              className="hidden md:block overflow-x-auto overscroll-x-contain relative select-none border-y border-rule"
            >
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-rule bg-canvas">
                    <th
                      ref={stickyColRef}
                      className="px-3.5 py-3 sticky left-0 z-40 bg-canvas w-[200px] min-w-[200px] max-w-[200px] lg:w-[240px] lg:min-w-[240px] lg:max-w-[240px] border-r border-rule shadow-[4px_0_12px_-6px_rgba(0,0,0,0.12)] dark:shadow-[4px_0_14px_-6px_rgba(0,0,0,0.45)] font-mono text-[10px] font-medium uppercase tracking-wider text-ink-faint"
                    >
                      Habit
                    </th>

                    {monthDays.map(day => (
                      <th
                        key={day.dateKey}
                        data-is-today={day.isToday}
                        className={`px-1 py-2.5 text-center min-w-[38px] border-l border-rule/60 transition-colors font-mono tabular-nums ${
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
                    const streak = calculateHabitStreak(
                      habit,
                      habitLogs,
                      salahLogs,
                      undefined,
                      pausePeriods
                    );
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
                        {/* Solid Opaque Sticky Habit Column */}
                        <td className="px-3.5 py-2.5 sticky left-0 z-20 bg-canvas group-hover:bg-surface-subtle w-[200px] min-w-[200px] max-w-[200px] lg:w-[240px] lg:min-w-[240px] lg:max-w-[240px] border-r border-rule shadow-[4px_0_12px_-6px_rgba(0,0,0,0.12)] dark:shadow-[4px_0_14px_-6px_rgba(0,0,0,0.45)] transition-colors">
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
                              <div className="text-[10px] text-ink-faint mt-0.5 capitalize truncate">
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
                          const meta = getCellMeta(habit, day);

                          return (
                            <td
                              key={day.dateKey}
                              className={`p-1 text-center border-l border-rule/50 ${
                                day.isToday
                                  ? 'bg-accent-soft/30'
                                  : day.isWeekend
                                  ? 'bg-surface-subtle/35'
                                  : ''
                              }`}
                            >
                              <HabitDayCellButton
                                habit={habit}
                                day={day}
                                status={meta.status}
                                isScheduled={meta.isScheduled}
                                isPaused={meta.isPaused}
                                salahScore={meta.salahScore}
                                isAllJamaah={meta.isAllJamaah}
                                sizeClass="w-8 h-8"
                                onToggleHabitDay={onToggleHabitDay}
                                onOpenSalahModal={onOpenSalahModal}
                              />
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
                    <td className="px-3.5 py-2.5 sticky left-0 z-30 bg-canvas w-[200px] min-w-[200px] max-w-[200px] lg:w-[240px] lg:min-w-[240px] lg:max-w-[240px] border-r border-rule shadow-[4px_0_12px_-6px_rgba(0,0,0,0.12)] dark:shadow-[4px_0_14px_-6px_rgba(0,0,0,0.45)] font-medium text-ink-faint text-[10px] uppercase tracking-wider">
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

            {habits.length === 1 && habits[0]?.isSalah && onOpenNewHabitModal && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
                <span>
                  Track personal habits alongside Salah whenever you&apos;re ready.
                </span>
                <button
                  type="button"
                  onClick={onOpenNewHabitModal}
                  className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline touch-manipulation"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add a habit</span>
                </button>
              </div>
            )}
          </>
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
