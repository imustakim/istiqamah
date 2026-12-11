import React, { useState } from 'react';
import { Moon, Sparkles } from 'lucide-react';
import {
  SalahLogs,
  QazaBank,
  DailySalahLog,
  FastingLogs,
  FastingType,
  ObligatoryPrayerKey,
  PausePeriod,
  PauseReason,
  PrayerSettings,
  PrayerStatus,
  RawatibKey
} from '../types';
import { formatDateKey, getMonthDaysArray, getMonthName, getSalahDailyScore, parseDateKey } from '../utils/dateUtils';
import { formatHijriDate } from '../utils/hijriDate';
import {
  calculateDailyPrayerTimes,
  formatPrayerTime,
  getMethodShortLabel
} from '../utils/prayerTimes';
import {
  OBLIGATORY_PRAYER_KEYS,
  OBLIGATORY_PRAYERS,
  countRawatibRakats,
  createEmptySalahLog,
  isPrayerCompleted
} from '../utils/salahUtils';
import { useTodayKey } from '../hooks/useTodayKey';
import { QazaTrackerCard } from './QazaTrackerCard';
import { PauseModeCard } from './PauseModeCard';
import { RawatibStrip } from './RawatibStrip';
import { FastingCard } from './FastingCard';
import { MonthSwitcher } from './ui/MonthSwitcher';

interface SalahDashboardProps {
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number, year: number) => void;
  salahLogs: SalahLogs;
  qazaBank: QazaBank;
  pausePeriods: readonly PausePeriod[];
  prayerSettings?: PrayerSettings;
  fastingLogs: FastingLogs;
  qazaFastsDue: number;
  onUpdateSalahLog: (dateKey: string, log: DailySalahLog) => void;
  onUpdateQazaBank: (bank: QazaBank) => void;
  onAddQazaToBank: (prayer: ObligatoryPrayerKey, dateKey: string) => void;
  onStartPause: (reason: PauseReason, protectSpiritualHabits: boolean, startDate: string) => void;
  onEndPause: (pauseId: string) => void;
  onDeletePause: (pauseId: string) => void;
  onOpenPrayerSettings: () => void;
  onSetFastingLog: (dateKey: string, fastingType: FastingType | null) => void;
  onAdjustQazaFasts: (delta: number) => void;
  onSoundTrigger?: () => void;
}

export const SalahDashboard: React.FC<SalahDashboardProps> = ({
  selectedMonth,
  selectedYear,
  onMonthChange,
  salahLogs,
  qazaBank,
  pausePeriods,
  prayerSettings,
  fastingLogs,
  qazaFastsDue,
  onUpdateSalahLog,
  onUpdateQazaBank,
  onAddQazaToBank,
  onStartPause,
  onEndPause,
  onDeletePause,
  onOpenPrayerSettings,
  onSetFastingLog,
  onAdjustQazaFasts,
  onSoundTrigger
}) => {
  const { todayKey, now: todayNow } = useTodayKey();
  const [pickedDateKey, setPickedDateKey] = useState<string | null>(null);

  const todayDate = parseDateKey(todayKey);
  const isCurrentMonth =
    todayDate.getFullYear() === selectedYear && todayDate.getMonth() === selectedMonth;
  const fallbackDateKey = isCurrentMonth
    ? todayKey
    : formatDateKey(new Date(selectedYear, selectedMonth, 1));

  const pickedInSelectedMonth = (() => {
    if (!pickedDateKey) return false;
    const parsed = parseDateKey(pickedDateKey);
    return parsed.getFullYear() === selectedYear && parsed.getMonth() === selectedMonth;
  })();

  const selectedDateKey = pickedInSelectedMonth && pickedDateKey ? pickedDateKey : fallbackDateKey;
  const selectedDate = parseDateKey(selectedDateKey);
  const selectedHijri = formatHijriDate(selectedDate);
  const currentLog = salahLogs[selectedDateKey] || createEmptySalahLog();
  const daySchedule = prayerSettings
    ? calculateDailyPrayerTimes(prayerSettings, selectedDate)
    : null;

  const monthDays = getMonthDaysArray(selectedYear, selectedMonth, todayNow);

  let totalPrayersLogged = 0;
  let totalPrayed = 0;
  let totalActuallyPrayed = 0;
  let totalJamaah = 0;
  let perfectDays = 0;
  let tahajjudCount = 0;
  let duhaCount = 0;
  let rawatibRakatsTotal = 0;

  monthDays.forEach(day => {
    if (!day.isPastOrToday) return;
    const log = salahLogs[day.dateKey];
    if (!log) return;

    if (log.tahajjud) tahajjudCount++;
    if (log.duha) duhaCount++;
    rawatibRakatsTotal += countRawatibRakats(log);

    let dayCompleted = 0;

    OBLIGATORY_PRAYER_KEYS.forEach(key => {
      const status = log[key];
      if (!status || status === 'unlogged') return;
      totalPrayersLogged++;
      if (isPrayerCompleted(status)) {
        totalPrayed++;
        dayCompleted++;
        if (status !== 'excused') {
          totalActuallyPrayed++;
        }
      }
      if (status === 'jamaah') totalJamaah++;
    });

    if (dayCompleted === 5) {
      perfectDays++;
    }
  });

  const completionPercentage =
    totalPrayersLogged > 0 ? Math.round((totalPrayed / totalPrayersLogged) * 100) : 0;

  const jamaahPercentage =
    totalActuallyPrayed > 0 ? Math.round((totalJamaah / totalActuallyPrayed) * 100) : 0;

  const setStatus = (prayer: ObligatoryPrayerKey, status: PrayerStatus) => {
    const nextStatus = currentLog[prayer] === status ? 'unlogged' : status;
    onUpdateSalahLog(selectedDateKey, {
      ...currentLog,
      [prayer]: nextStatus
    });
    if (onSoundTrigger && (nextStatus === 'completed' || nextStatus === 'jamaah')) {
      onSoundTrigger();
    }
  };

  const toggleRawatib = (key: RawatibKey) => {
    onUpdateSalahLog(selectedDateKey, {
      ...currentLog,
      rawatib: {
        ...(currentLog.rawatib || {}),
        [key]: !currentLog.rawatib?.[key]
      }
    });
  };

  const handleBankQaza = (prayer: ObligatoryPrayerKey) => {
    onAddQazaToBank(prayer, selectedDateKey);
  };

  const formattedSelectedDate = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="space-y-8">
      {/* Top Bar: Month Switcher + Prayer Times Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <MonthSwitcher
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onMonthChange={onMonthChange}
        />

        <button
          type="button"
          onClick={onOpenPrayerSettings}
          className="px-3 py-1.5 rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-xs font-medium transition-colors"
        >
          {prayerSettings
            ? `${prayerSettings.locationLabel} · ${getMethodShortLabel(prayerSettings.method)}`
            : 'Set offline prayer times'}
        </button>
      </div>

      {/* Open 4-Column Typographic Metric Strip */}
      <section
        aria-label="Monthly Salah overview"
        className="border-y border-rule grid grid-cols-2 lg:grid-cols-4 gap-px bg-rule"
      >
        <div className="bg-canvas py-4 sm:py-5 px-3 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
            Salah Completion
          </div>
          <div className="font-mono text-3xl font-normal tracking-tight text-ink mt-1.5 tabular-nums">
            {completionPercentage}%
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1 tabular-nums">
            {totalPrayed} / {totalPrayersLogged} logged
          </div>
        </div>

        <div className="bg-canvas py-4 sm:py-5 px-3 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
            In Jama&apos;ah
          </div>
          <div className="font-mono text-3xl font-normal tracking-tight text-ink mt-1.5 tabular-nums">
            {totalJamaah}
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1 tabular-nums">
            {jamaahPercentage}% congregation
          </div>
        </div>

        <div className="bg-canvas py-4 sm:py-5 px-3 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
            5/5 Days
          </div>
          <div className="font-mono text-3xl font-normal tracking-tight text-accent mt-1.5 tabular-nums">
            {perfectDays}
          </div>
          <div className="text-[11px] text-ink-muted mt-1">
            In {getMonthName(selectedMonth)}
          </div>
        </div>

        <div className="bg-canvas py-4 sm:py-5 px-3 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
            Sunnah &amp; Nafl
          </div>
          <div className="font-mono text-3xl font-normal tracking-tight text-ink mt-1.5 tabular-nums">
            {tahajjudCount + duhaCount}
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1 tabular-nums">
            {tahajjudCount} Tahajjud · {duhaCount} Duha
            {rawatibRakatsTotal > 0 ? ` · ${rawatibRakatsTotal}r Rawatib` : ''}
          </div>
        </div>
      </section>

      {/* Pause Mode Bar */}
      <PauseModeCard
        pausePeriods={pausePeriods}
        onStartPause={onStartPause}
        onEndPause={onEndPause}
        onDeletePause={onDeletePause}
      />

      {/* Asymmetric 4 / 8 Split: Monthly Calendar + Daily Prayer Record */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left (4 cols): Minimalist Monthly Calendar */}
        <section className="lg:col-span-4 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-medium text-ink">Monthly Map</h3>
            <span className="text-[11px] text-ink-faint">Select a day</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div
                key={d}
                className="font-mono text-[10px] uppercase tracking-wider text-ink-faint py-1"
              >
                {d}
              </div>
            ))}

            {Array.from({ length: monthDays[0]?.dayOfWeek || 0 }).map((_, i) => (
              <div key={`empty-${i}`} className="p-1" />
            ))}

            {monthDays.map(day => {
              const log = salahLogs[day.dateKey];
              const isSelected = day.dateKey === selectedDateKey;
              const isToday = day.isToday;
              const score = getSalahDailyScore(salahLogs, day.dateKey, pausePeriods, todayKey);
              const completedCount = score.completedPrayers;
              const isAllJamaah =
                Boolean(log) && OBLIGATORY_PRAYER_KEYS.every(k => log?.[k] === 'jamaah');

              let cellTone = 'bg-surface-subtle/70 text-ink-muted hover:bg-surface-hover';
              if (score.isExcused) {
                cellTone = 'bg-tone text-tone-ink';
              } else if (isAllJamaah) {
                cellTone = 'bg-ink text-canvas font-semibold';
              } else if (completedCount === 5) {
                cellTone = 'bg-accent text-accent-ink font-semibold';
              } else if (completedCount >= 3) {
                cellTone = 'bg-accent/75 text-accent-ink font-medium';
              } else if (completedCount > 0) {
                cellTone = 'bg-accent-soft text-accent';
              }

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setPickedDateKey(day.dateKey)}
                  aria-label={`${day.dateKey}: ${score.isExcused ? 'Excused' : `${completedCount} of 5 prayers`}`}
                  aria-pressed={isSelected}
                  className={`min-h-[42px] py-2 px-1 rounded-md text-[11px] font-mono touch-manipulation flex flex-col items-center justify-center transition-all relative tabular-nums ${cellTone} ${
                    isSelected
                      ? 'ring-2 ring-ink ring-offset-2 ring-offset-canvas z-10'
                      : ''
                  }`}
                >
                  <span>{day.dayNumber}</span>
                  {score.isExcused ? (
                    <span className="text-[9px] leading-none mt-0.5">Exc</span>
                  ) : completedCount > 0 ? (
                    <span className="text-[9px] opacity-85 leading-none mt-0.5">
                      {completedCount}/5
                    </span>
                  ) : null}
                  {isToday && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent ring-1 ring-canvas"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3.5 text-[11px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-accent" /> 5/5
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-ink" /> All Jama&apos;ah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-accent-soft" /> Partial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-tone" /> Excused
            </span>
          </div>
        </section>

        {/* Right (8 cols): Daily Prayer Record */}
        <section className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-rule">
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                <span className="uppercase tracking-widest text-accent font-medium">
                  {selectedDateKey === todayKey ? 'Today' : 'Selected'}
                </span>
                {selectedHijri && (
                  <>
                    <span className="text-rule-strong">/</span>
                    <span className="tabular-nums">{selectedHijri}</span>
                  </>
                )}
              </div>
              <h3 className="text-lg font-medium tracking-tight text-ink mt-1">
                {formattedSelectedDate}
              </h3>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  onUpdateSalahLog(selectedDateKey, {
                    ...currentLog,
                    fajr: 'jamaah',
                    dhuhr: 'jamaah',
                    asr: 'jamaah',
                    maghrib: 'jamaah',
                    isha: 'jamaah'
                  });
                }}
                className="px-2.5 py-1.5 rounded-md border border-rule bg-surface/60 hover:bg-ink hover:text-canvas hover:border-ink text-ink font-medium transition-colors"
              >
                All Jama&apos;ah
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSalahLog(selectedDateKey, {
                    ...currentLog,
                    fajr: 'completed',
                    dhuhr: 'completed',
                    asr: 'completed',
                    maghrib: 'completed',
                    isha: 'completed'
                  });
                }}
                className="px-2.5 py-1.5 rounded-md bg-accent-soft hover:bg-accent hover:text-accent-ink text-accent font-medium transition-colors"
              >
                All On Time
              </button>
            </div>
          </div>

          {/* 5 Obligatory Prayer Rows */}
          <div className="divide-y divide-rule">
            {OBLIGATORY_PRAYERS.map(({ key, label, arabic, fardRakats, timeHint }) => {
              const status = currentLog[key] || 'unlogged';

              return (
                <div
                  key={key}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col xl:flex-row xl:items-center justify-between gap-3"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-medium text-ink text-sm w-16 shrink-0">
                      {label}
                    </span>
                    <span className="font-arabic text-base text-ink-muted leading-none w-12 shrink-0">
                      {arabic}
                    </span>
                    <span className="font-mono text-[11px] text-ink-faint truncate tabular-nums">
                      {daySchedule
                        ? `${fardRakats} · ${formatPrayerTime(daySchedule[key], prayerSettings?.timeZone)}${
                            key === 'fajr'
                              ? ` (Sunrise ${formatPrayerTime(daySchedule.sunrise, prayerSettings?.timeZone)})`
                              : ''
                          }`
                        : `${fardRakats} · ${timeHint}`}
                    </span>
                  </div>

                  {/* Minimal Segmented Status Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={status === 'jamaah'}
                      onClick={() => setStatus(key, 'jamaah')}
                      className={`px-2.5 py-1.5 min-h-[38px] touch-manipulation rounded-md text-xs font-medium border transition-colors ${
                        status === 'jamaah'
                          ? 'bg-ink text-canvas border-ink'
                          : 'bg-surface/60 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
                      }`}
                    >
                      Jama&apos;ah
                    </button>

                    <button
                      type="button"
                      aria-pressed={status === 'completed'}
                      onClick={() => setStatus(key, 'completed')}
                      className={`px-2.5 py-1.5 min-h-[38px] touch-manipulation rounded-md text-xs font-medium border transition-colors ${
                        status === 'completed'
                          ? 'bg-accent text-accent-ink border-accent'
                          : 'bg-surface/60 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
                      }`}
                    >
                      On Time
                    </button>

                    <button
                      type="button"
                      aria-pressed={status === 'late'}
                      onClick={() => setStatus(key, 'late')}
                      className={`px-2.5 py-1.5 min-h-[38px] touch-manipulation rounded-md text-xs font-medium border transition-colors ${
                        status === 'late'
                          ? 'bg-tone text-ink border-rule-strong'
                          : 'bg-surface/60 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
                      }`}
                    >
                      Late
                    </button>

                    <button
                      type="button"
                      aria-pressed={status === 'missed'}
                      onClick={() => setStatus(key, 'missed')}
                      className={`px-2.5 py-1.5 min-h-[38px] touch-manipulation rounded-md text-xs font-medium border transition-colors ${
                        status === 'missed'
                          ? 'bg-missed text-missed-ink border-missed'
                          : 'bg-surface/60 text-ink-muted border-rule hover:border-missed/50 hover:text-missed'
                      }`}
                    >
                      Missed
                    </button>

                    <button
                      type="button"
                      aria-pressed={status === 'excused'}
                      onClick={() => setStatus(key, 'excused')}
                      title="Legitimate exemption (preserves streaks)"
                      className={`px-2.5 py-1.5 min-h-[38px] touch-manipulation rounded-md text-xs font-medium border transition-colors ${
                        status === 'excused'
                          ? 'bg-tone text-ink border-rule-strong'
                          : 'bg-surface/60 text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
                      }`}
                    >
                      Excused
                    </button>

                    {status === 'missed' && (
                      <button
                        type="button"
                        onClick={() => handleBankQaza(key)}
                        className="text-[11px] font-medium text-missed hover:underline px-1.5"
                        title="Add 1 prayer to Qaza"
                      >
                        + Add Qaza
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sunnah Rawatib + Voluntary Prayers + Note */}
          <div className="pt-5 border-t border-rule space-y-4">
            <RawatibStrip rawatib={currentLog.rawatib} onToggleSlot={toggleRawatib} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={Boolean(currentLog.tahajjud)}
                onClick={() => {
                  onUpdateSalahLog(selectedDateKey, {
                    ...currentLog,
                    tahajjud: !currentLog.tahajjud
                  });
                }}
                className={`px-3.5 py-2.5 rounded-md border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                  currentLog.tahajjud
                    ? 'border-accent/40 bg-accent-soft text-accent'
                    : 'border-rule bg-surface/60 text-ink-muted hover:border-rule-strong hover:text-ink'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Moon className="w-3.5 h-3.5" />
                  <span>Tahajjud (Qiyam al-Layl)</span>
                </span>
                <span className="font-mono text-[11px]">
                  {currentLog.tahajjud ? 'Prayed' : '—'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={Boolean(currentLog.duha)}
                onClick={() => {
                  onUpdateSalahLog(selectedDateKey, {
                    ...currentLog,
                    duha: !currentLog.duha
                  });
                }}
                className={`px-3.5 py-2.5 rounded-md border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                  currentLog.duha
                    ? 'border-accent/40 bg-accent-soft text-accent'
                    : 'border-rule bg-surface/60 text-ink-muted hover:border-rule-strong hover:text-ink'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Salāt al-Duha</span>
                </span>
                <span className="font-mono text-[11px]">
                  {currentLog.duha ? 'Prayed' : '—'}
                </span>
              </button>
            </div>

            <div>
              <label
                htmlFor={`salah-dashboard-note-${selectedDateKey}`}
                className="block font-mono text-[10px] uppercase tracking-wider font-medium text-ink-faint mb-1.5"
              >
                Prayer Note (Optional)
              </label>
              <input
                id={`salah-dashboard-note-${selectedDateKey}`}
                type="text"
                value={currentLog.notes || ''}
                onChange={e =>
                  onUpdateSalahLog(selectedDateKey, {
                    ...currentLog,
                    notes: e.target.value
                  })
                }
                placeholder="e.g. Prayed Fajr at masjid, quiet khushu'..."
                className="w-full px-3.5 py-2 rounded-lg border border-rule bg-surface/60 text-xs text-ink placeholder:text-ink-faint focus:outline-none focus:bg-surface focus:border-accent transition-colors"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Sunnah & Qaza Fasting (Sawm) */}
      <FastingCard
        selectedDateKey={selectedDateKey}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        fastingLogs={fastingLogs}
        qazaFastsDue={qazaFastsDue}
        onSelectDate={setPickedDateKey}
        onSetFastingLog={onSetFastingLog}
        onAdjustQazaFasts={onAdjustQazaFasts}
      />

      {/* Make-Up Prayers (Qaza) */}
      <QazaTrackerCard
        qazaBank={qazaBank}
        onUpdateQazaBank={onUpdateQazaBank}
        onSoundTrigger={onSoundTrigger}
      />
    </div>
  );
};
