import React from 'react';
import { Check, Plus } from 'lucide-react';
import { FastingLogs, FastingType } from '../types';
import { getMonthDaysArray, getMonthName, parseDateKey } from '../utils/dateUtils';
import { getHijriParts, getSunnahFastingCue } from '../utils/hijriDate';

interface FastingCardProps {
  selectedDateKey: string;
  selectedMonth: number;
  selectedYear: number;
  fastingLogs: FastingLogs;
  qazaFastsDue: number;
  onSelectDate: (dateKey: string) => void;
  onSetFastingLog: (dateKey: string, fastingType: FastingType | null) => void;
  onAdjustQazaFasts: (delta: number) => void;
}

const FASTING_OPTIONS: ReadonlyArray<{ key: FastingType; label: string }> = [
  { key: 'sunnah', label: 'Sunnah' },
  { key: 'qaza', label: 'Qaza' },
  { key: 'shawwal', label: 'Shawwal' },
  { key: 'ramadan', label: 'Ramadan' },
  { key: 'nafl', label: 'Nafl' }
];

export const FastingCard: React.FC<FastingCardProps> = ({
  selectedDateKey,
  selectedMonth,
  selectedYear,
  fastingLogs,
  qazaFastsDue,
  onSelectDate,
  onSetFastingLog,
  onAdjustQazaFasts
}) => {
  const selectedDate = parseDateKey(selectedDateKey);
  const selectedHijriYear = getHijriParts(selectedDate)?.year ?? null;
  const selectedCue = getSunnahFastingCue(selectedDate);
  const currentFast = fastingLogs[selectedDateKey];

  const monthDays = getMonthDaysArray(selectedYear, selectedMonth);
  const monthFasts = monthDays.filter(d => Boolean(fastingLogs[d.dateKey])).length;
  const shawwalFasts = Object.entries(fastingLogs).filter(([dateKey, type]) => {
    if (type !== 'shawwal') return false;
    if (selectedHijriYear !== null) {
      return getHijriParts(parseDateKey(dateKey))?.year === selectedHijriYear;
    }
    return dateKey.startsWith(`${selectedYear}-`);
  }).length;

  const sunnahDaysInMonth = monthDays
    .map(day => ({
      day,
      cue: getSunnahFastingCue(parseDateKey(day.dateKey))
    }))
    .filter(item => item.cue.isSunnahDay)
    .slice(0, 12);

  return (
    <section
      aria-label="Fasting and Sawm"
      className="border-t border-rule pt-8 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h3 className="text-lg font-medium tracking-tight text-ink">
              Fasting &amp; Sawm
            </h3>
            <span className="font-arabic text-base text-ink-muted leading-none">الصيام</span>
          </div>
          <p className="font-mono text-xs text-ink-muted mt-1 tabular-nums">
            {monthFasts} {monthFasts === 1 ? 'fast' : 'fasts'} in {getMonthName(selectedMonth)}
            {shawwalFasts > 0 ? ` · ${Math.min(6, shawwalFasts)}/6 Shawwal` : ''}
          </p>
        </div>

        {/* Qaza Fasts Due Inline Counter */}
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-ink-faint">
              Qaza Fasts Remaining
            </div>
            <div className="text-xl font-medium text-ink leading-tight">
              {qazaFastsDue}
            </div>
          </div>
          <div className="flex items-center gap-1 font-sans">
            <button
              type="button"
              disabled={qazaFastsDue === 0}
              onClick={() => onAdjustQazaFasts(-1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] touch-manipulation rounded-md bg-accent hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-ink-faint text-accent-ink text-xs font-medium transition-colors"
            >
              <span>-1 Made Up</span>
            </button>
            <button
              type="button"
              onClick={() => onAdjustQazaFasts(1)}
              aria-label="Add 1 missed Qaza fast"
              title="Add 1 Qaza fast"
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center touch-manipulation rounded-md border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Selected Day Fasting Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">
            Log for <span className="font-mono text-ink tabular-nums">{selectedDateKey}</span>
          </span>
          {selectedCue.isSunnahDay ? (
            <span className="font-mono text-[11px] text-accent">
              {selectedCue.labels.join(' · ')}
            </span>
          ) : selectedCue.isProhibitedDay ? (
            <span className="text-[11px] text-missed">
              {selectedCue.prohibitedReason === 'eid-al-fitr'
                ? 'Fasting is prohibited on Eid al-Fitr (1 Shawwal).'
                : selectedCue.prohibitedReason === 'eid-al-adha'
                ? 'Fasting is prohibited on Eid al-Adha (10 Dhul-Hijjah).'
                : 'Fasting is prohibited during Ayyam al-Tashriq (11–13 Dhul-Hijjah).'}
            </span>
          ) : selectedCue.isRamadan ? (
            <span className="font-mono text-[11px] text-accent">
              Ramadan · Obligatory fast
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FASTING_OPTIONS.map(({ key, label }) => {
            const isSelected = currentFast === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSetFastingLog(selectedDateKey, isSelected ? null : key)}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors min-h-[36px] ${
                  isSelected
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-surface/60 border-rule text-ink-muted hover:border-rule-strong hover:text-ink'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sunnah Fasting Days in Month */}
      {sunnahDaysInMonth.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint flex items-baseline gap-1.5 flex-wrap">
            <span>Sunnah Fasting Days · Mon · Thu · Ayyam al-Bid</span>
            <span className="font-arabic text-xs normal-case tracking-normal text-ink-muted">
              أيام البيض
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sunnahDaysInMonth.map(({ day, cue }) => {
              const logged = Boolean(fastingLogs[day.dateKey]);
              const isSelected = day.dateKey === selectedDateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onSelectDate(day.dateKey)}
                  title={`${day.dateKey}: ${cue.labels.join(', ')}`}
                  className={`px-2.5 py-1.5 min-h-[34px] touch-manipulation rounded-md border text-[11px] font-mono inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                    logged
                      ? 'bg-accent text-accent-ink border-accent'
                      : cue.isAyyamAlBid
                      ? 'bg-accent-soft text-accent border-accent/25'
                      : 'bg-surface/60 border-rule text-ink-muted hover:border-rule-strong hover:text-ink'
                  } ${isSelected ? 'ring-1 ring-ink' : ''}`}
                >
                  <span>
                    {day.dayNameShort} {day.dayNumber}
                  </span>
                  {cue.isAyyamAlBid && cue.hijriDay && (
                    <span className="text-[10px] opacity-80">({cue.hijriDay})</span>
                  )}
                  {logged && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
