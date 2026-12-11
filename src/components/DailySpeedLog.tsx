import React, { useEffect, useState } from 'react';
import {
  Check, ChevronLeft, ChevronRight,
  ArrowUpRight, Minus, Plus, Shield
} from 'lucide-react';
import {
  Habit,
  HabitCategory,
  HabitLogs,
  SalahLogs,
  DailySalahLog,
  DailyReflection,
  DailyReflections,
  ObligatoryPrayerKey,
  PausePeriod,
  PrayerSettings,
  PrayerStatus
} from '../types';
import { formatDateKey, calculateHabitStreak, isHabitDoneOnDate } from '../utils/dateUtils';
import { formatHijriDate } from '../utils/hijriDate';
import {
  calculateDailyPrayerTimes,
  formatPrayerTime,
  formatTimeRemaining,
  getLivePrayerStatus
} from '../utils/prayerTimes';
import {
  OBLIGATORY_PRAYERS,
  PAUSE_REASON_LABELS,
  countCompletedPrayers,
  createEmptySalahLog,
  getPauseForDate,
  isPrayerCompleted
} from '../utils/salahUtils';
import { STARTER_HABIT_SUGGESTIONS } from '../utils/storage';
import { MuhasabahCard } from './MuhasabahCard';

interface DailySpeedLogProps {
  habits: Habit[];
  habitLogs: HabitLogs;
  salahLogs: SalahLogs;
  reflections: DailyReflections;
  pausePeriods: readonly PausePeriod[];
  prayerSettings?: PrayerSettings;
  categories: HabitCategory[];
  totalHabitsCount: number;
  filterCategory: string;
  onFilterChange: (category: string) => void;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
  onUpdateSalahLog: (dateKey: string, log: DailySalahLog) => void;
  onMarkAllDone: (dateKey: string, habitIds: string[]) => void;
  onSaveReflection: (dateKey: string, reflection: DailyReflection | null) => void;
  onOpenSalahModal: (dateKey: string) => void;
  onOpenSalahTab: () => void;
  onOpenPrayerSettings: () => void;
  onSoundTrigger?: () => void;
  showWelcomeStrip?: boolean;
  onStartTour?: () => void;
  onClearSampleData?: () => void;
  onDismissWelcome?: () => void;
  onOpenNewHabitModal?: () => void;
  onQuickAddHabit?: (habit: Habit) => void;
}

export const DailySpeedLog: React.FC<DailySpeedLogProps> = ({
  habits,
  habitLogs,
  salahLogs,
  reflections,
  pausePeriods,
  prayerSettings,
  categories,
  totalHabitsCount,
  filterCategory,
  onFilterChange,
  onToggleHabitDay,
  onUpdateSalahLog,
  onMarkAllDone,
  onSaveReflection,
  onOpenSalahModal,
  onOpenSalahTab,
  onOpenPrayerSettings,
  onSoundTrigger,
  showWelcomeStrip,
  onStartTour,
  onClearSampleData,
  onDismissWelcome,
  onOpenNewHabitModal,
  onQuickAddHabit
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [todayKey] = useState<string>(() => formatDateKey(new Date()));
  const [now, setNow] = useState<Date>(() => new Date());
  const dateKey = formatDateKey(selectedDate);
  const isToday = dateKey === todayKey;
  const hijriDate = formatHijriDate(selectedDate);

  useEffect(() => {
    if (!prayerSettings || !isToday) return;
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, [prayerSettings, isToday]);

  const livePrayer = prayerSettings && isToday ? getLivePrayerStatus(prayerSettings, now) : null;
  const daySchedule = prayerSettings
    ? livePrayer?.schedule ?? calculateDailyPrayerTimes(prayerSettings, selectedDate)
    : null;

  const handlePrevDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
  };

  const handleNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    setSelectedDate(next);
  };

  const handleJumpToday = () => {
    setSelectedDate(new Date());
  };

  const activePause = getPauseForDate(pausePeriods, dateKey);
  const completedHabitsCount = habits.filter(h =>
    isHabitDoneOnDate(h, dateKey, habitLogs, salahLogs, pausePeriods)
  ).length;
  const completionRate =
    habits.length > 0 ? Math.round((completedHabitsCount / habits.length) * 100) : 0;
  const isAllComplete = habits.length > 0 && completedHabitsCount === habits.length;

  const currentSalah = salahLogs[dateKey] || createEmptySalahLog();
  const salahCompletedCount =
    activePause && !salahLogs[dateKey] ? 5 : countCompletedPrayers(currentSalah);
  const nonSalahHabits = habits.filter(h => !h.isSalah);

  const handleQuickPrayer = (prayer: ObligatoryPrayerKey, status: PrayerStatus) => {
    onUpdateSalahLog(dateKey, {
      ...currentSalah,
      [prayer]: status
    });
    if (onSoundTrigger && (status === 'completed' || status === 'jamaah')) {
      onSoundTrigger();
    }
  };

  const handleMarkAllDone = () => {
    onMarkAllDone(
      dateKey,
      habits.map(h => h.id)
    );
  };

  const formattedGregorian = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="space-y-8">
      {/* Optional Welcome Strip for First-Time Users */}
      {showWelcomeStrip && (
        <section
          aria-label="Welcome to Istiqāmah"
          className="pb-5 border-b border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-onboarding-enter"
        >
          <div className="space-y-1">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-base font-medium tracking-tight text-ink">
                Welcome to Istiqāmah
              </h2>
              <span className="font-arabic text-base text-ink-muted leading-none">
                استقامة
              </span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              You&apos;re viewing preloaded sample data across all tabs. Take the quick tour or
              clear the sample data whenever you&apos;re ready to start fresh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium touch-manipulation transition-all active:scale-[0.98]"
              >
                Take a quick tour
              </button>
            )}
            {onClearSampleData && (
              <button
                type="button"
                onClick={onClearSampleData}
                className="px-3 py-2 rounded-lg border border-rule-strong bg-surface hover:border-ink text-ink text-xs font-medium touch-manipulation transition-colors"
              >
                Clear sample data
              </button>
            )}
            {onDismissWelcome && (
              <button
                type="button"
                onClick={onDismissWelcome}
                className="px-2.5 py-2 rounded-lg text-ink-faint hover:text-ink text-xs font-medium touch-manipulation transition-colors"
              >
                Dismiss
              </button>
            )}
          </div>
        </section>
      )}

      {/* Top Architectural Header Band */}
      <section className="pb-7 border-b border-rule flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-mono uppercase tracking-widest text-[11px] font-medium text-accent">
              {isToday ? 'Today' : 'Daily Log'}
            </span>
            {hijriDate && (
              <>
                <span className="text-rule-strong">/</span>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {hijriDate}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-ink leading-none">
              {formattedGregorian}
            </h1>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevDay}
                aria-label="Previous day"
                className="p-1.5 rounded-md border border-rule bg-surface/60 hover:bg-surface-hover hover:border-rule-strong text-ink-muted hover:text-ink transition-colors active:scale-[0.97]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextDay}
                aria-label="Next day"
                className="p-1.5 rounded-md border border-rule bg-surface/60 hover:bg-surface-hover hover:border-rule-strong text-ink-muted hover:text-ink transition-colors active:scale-[0.97]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {!isToday && (
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="ml-1 px-2.5 py-1 rounded-md text-xs font-medium bg-accent-soft text-accent hover:bg-accent hover:text-accent-ink transition-colors"
                >
                  Today
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Monospace Completion Readout */}
        <div className="flex items-end justify-between md:justify-end gap-4 sm:gap-6">
          <div className="flex-1 sm:flex-none sm:min-w-[164px] md:text-right">
            <div className="flex items-baseline md:justify-end gap-1.5 font-mono tabular-nums">
              <span className="text-3xl font-normal tracking-tight text-ink leading-none">
                {String(completedHabitsCount).padStart(2, '0')}
              </span>
              <span className="text-sm text-ink-faint">/{habits.length}</span>
              <span className="ml-2 text-xs font-medium text-accent">
                {completionRate}%
              </span>
            </div>
            <div className="w-full max-w-[160px] h-[2px] bg-rule rounded-full overflow-hidden mt-2.5 md:ml-auto">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleMarkAllDone}
            disabled={isAllComplete || habits.length === 0}
            className="px-3.5 py-2 rounded-lg border border-rule-strong bg-surface/80 hover:bg-ink hover:text-canvas hover:border-ink disabled:opacity-40 disabled:pointer-events-none text-ink text-xs font-medium transition-all active:scale-[0.98]"
          >
            {isAllComplete ? 'Completed' : 'Complete all'}
          </button>
        </div>
      </section>

      {/* Asymmetric 5 / 7 Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left Column (5 cols): Salah Timeline + Evening Muhasabah */}
        <div className="lg:col-span-5 space-y-8">
          <section aria-label="Daily Salah prayers" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-base font-medium text-ink">Salah</h2>
                  <span className="font-arabic text-base text-ink-muted leading-none">
                    الصلاة
                  </span>
                  <span className="font-mono text-xs text-ink-faint tabular-nums">
                    {salahCompletedCount}/5
                  </span>
                </div>
                {livePrayer && prayerSettings ? (
                  <p className="font-mono text-[11px] text-ink-muted mt-1 tabular-nums">
                    Next <span className="capitalize text-ink">{livePrayer.nextPrayer}</span>{' '}
                    <span className="text-accent">
                      {formatPrayerTime(livePrayer.nextPrayerTime, prayerSettings.timeZone)}
                    </span>{' '}
                    ({formatTimeRemaining(livePrayer.nextPrayerTime, now)})
                  </p>
                ) : (
                  <p className="text-xs text-ink-faint mt-1">
                    Five daily obligatory prayers
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={onOpenPrayerSettings}
                  className="text-ink-muted hover:text-ink transition-colors"
                >
                  {prayerSettings ? prayerSettings.locationLabel : 'Set times'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSalahModal(dateKey)}
                  className="inline-flex items-center gap-0.5 text-accent hover:text-accent-hover font-medium transition-colors"
                >
                  <span>Full log</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {activePause && (
              <div className="px-3 py-2 rounded-lg bg-tone/70 text-xs flex items-center justify-between gap-2 text-tone-ink">
                <span className="inline-flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Pause active · {PAUSE_REASON_LABELS[activePause.reason]}</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenSalahTab}
                  className="font-medium underline shrink-0"
                >
                  Manage
                </button>
              </div>
            )}

            {/* 5 Hairline Prayer Rows */}
            <div className="border-y border-rule divide-y divide-rule">
              {OBLIGATORY_PRAYERS.map(({ key: prayerKey, label, arabic }) => {
                const currentStatus = currentSalah[prayerKey] || 'unlogged';
                const isCompleted = isPrayerCompleted(currentStatus);
                const isJamaah = currentStatus === 'jamaah';
                const isLate = currentStatus === 'late';
                const isExcused = currentStatus === 'excused';
                const isMissed = currentStatus === 'missed';
                const isCurrentWindow = livePrayer?.currentPrayer === prayerKey;
                const prayerTimeLabel = daySchedule
                  ? formatPrayerTime(daySchedule[prayerKey], prayerSettings?.timeZone)
                  : null;

                const statusNote = isJamaah
                  ? "Jama'ah"
                  : isMissed
                  ? 'Missed'
                  : null;

                const buttonLabel = isExcused
                  ? 'Excused'
                  : isLate
                  ? 'Late'
                  : isCompleted
                  ? 'Prayed'
                  : 'Mark';

                return (
                  <div
                    key={prayerKey}
                    className={`py-3 flex items-center justify-between gap-3 ${
                      isCurrentWindow ? 'bg-accent-soft/35 -mx-2 px-2 rounded-md' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isCurrentWindow
                            ? 'bg-accent'
                            : isCompleted
                            ? 'bg-accent/55'
                            : isMissed
                            ? 'bg-missed'
                            : 'bg-rule-strong'
                        }`}
                      />
                      <span className="text-sm font-medium text-ink">{label}</span>
                      <span className="font-arabic text-sm text-ink-muted leading-none">
                        {arabic}
                      </span>
                      {prayerTimeLabel && (
                        <span className="font-mono text-[11px] text-ink-faint tabular-nums">
                          {prayerTimeLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {statusNote && (
                        <span
                          className={`text-[11px] mr-1 ${
                            isMissed ? 'text-missed font-medium' : 'hidden sm:inline text-ink-faint'
                          }`}
                        >
                          {statusNote}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-pressed={isCompleted}
                        aria-label={`${label}: ${buttonLabel}`}
                        onClick={() =>
                          handleQuickPrayer(prayerKey, isCompleted ? 'unlogged' : 'completed')
                        }
                        className={`h-9 px-2.5 rounded-md text-xs font-medium touch-manipulation inline-flex items-center gap-1 transition-all active:scale-[0.97] ${
                          isCompleted
                            ? 'bg-accent text-accent-ink'
                            : 'border border-rule bg-surface/60 text-ink-muted hover:text-ink hover:border-rule-strong'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{buttonLabel}</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={isJamaah}
                        aria-label={`Mark ${label} as Jama'ah`}
                        title="Prayed in congregation (Jama'ah)"
                        onClick={() =>
                          handleQuickPrayer(prayerKey, isJamaah ? 'completed' : 'jamaah')
                        }
                        className={`w-9 h-9 rounded-md text-xs font-mono font-medium touch-manipulation inline-flex items-center justify-center transition-all active:scale-[0.97] ${
                          isJamaah
                            ? 'bg-ink text-canvas'
                            : 'border border-rule bg-surface/60 text-ink-muted hover:text-ink hover:border-rule-strong'
                        }`}
                      >
                        J
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <MuhasabahCard
            dateKey={dateKey}
            reflection={reflections[dateKey]}
            onSaveReflection={onSaveReflection}
          />
        </div>

        {/* Right Column (7 cols): Daily Habits */}
        <section aria-label="Daily habits" className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-base font-medium text-ink">Habits</h2>
              <span className="font-mono text-xs text-ink-faint tabular-nums">
                {nonSalahHabits.filter(h => habitLogs[h.id]?.[dateKey] === 'done').length}/
                {nonSalahHabits.length}
              </span>
            </div>

            {/* Quiet Category Filter (only when multiple categories exist) */}
            {categories.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar text-xs pb-0.5">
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

          {nonSalahHabits.length === 0 ? (
            totalHabitsCount <= 1 ? (
              <div className="border-y border-rule py-7 space-y-4 animate-onboarding-enter">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-accent animate-gentle-pulse"
                    />
                    <h3 className="text-sm font-medium text-ink">
                      Build your own rhythm
                    </h3>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Start with one or two small habits you can keep every day.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onOpenNewHabitModal && (
                    <button
                      type="button"
                      onClick={onOpenNewHabitModal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium touch-manipulation transition-all active:scale-[0.98]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add your first habit</span>
                    </button>
                  )}
                </div>

                {onQuickAddHabit && (
                  <div className="pt-2 space-y-2">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Quick ideas
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {STARTER_HABIT_SUGGESTIONS.slice(0, 4).map(suggestion => (
                        <button
                          key={suggestion.id}
                          type="button"
                          onClick={() =>
                            onQuickAddHabit({
                              ...suggestion,
                              createdAt: todayKey
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-accent hover:text-ink text-xs text-ink-muted touch-manipulation transition-colors"
                        >
                          <Plus className="w-3 h-3 text-accent" />
                          <span>{suggestion.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-t border-rule py-12 text-center text-xs text-ink-muted">
                No additional habits in this category.
              </div>
            )
          ) : (
            <div className="border-y border-rule divide-y divide-rule">
              {nonSalahHabits.map(habit => {
                const status = habitLogs[habit.id]?.[dateKey] || 'none';
                const isDone = status === 'done';
                const isSkipped = status === 'skipped';
                const streak = calculateHabitStreak(habit, habitLogs, salahLogs, undefined, pausePeriods);

                return (
                  <button
                    key={habit.id}
                    type="button"
                    aria-pressed={isDone}
                    onClick={() => onToggleHabitDay(habit.id, dateKey)}
                    className={`w-full text-left py-3.5 px-2 -mx-2 rounded-lg hover:bg-surface-hover/55 flex items-center justify-between gap-4 transition-colors active:scale-[0.995] group ${
                      isSkipped ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Tactile Check Well */}
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                          isDone
                            ? 'bg-accent border-accent text-accent-ink'
                            : isSkipped
                            ? 'bg-tone border-rule-strong text-tone-ink'
                            : 'border-rule-strong bg-surface/60 group-hover:border-accent'
                        }`}
                      >
                        {isDone ? (
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        ) : isSkipped ? (
                          <Minus className="w-3 h-3 stroke-[2.25]" />
                        ) : null}
                      </span>

                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: habit.color }}
                      />

                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate transition-colors ${
                            isSkipped
                              ? 'line-through text-ink-muted'
                              : isDone
                              ? 'text-ink'
                              : 'text-ink group-hover:text-accent'
                          }`}
                        >
                          {habit.name}
                        </div>
                        <div className="text-[11px] text-ink-faint mt-0.5 truncate">
                          {habit.category}
                          {habit.description ? ` · ${habit.description}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                      {isSkipped && <span className="text-[11px] text-ink-faint">Skipped</span>}
                      <span
                        className={
                          streak.currentStreak > 0 ? 'text-ink-muted font-medium' : 'text-ink-faint'
                        }
                      >
                        {streak.currentStreak}d
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
