import React, { useId } from 'react';
import { X, Check, Moon, Sparkles } from 'lucide-react';
import {
  DailySalahLog,
  LoggedPrayerStatus,
  ObligatoryPrayerKey,
  PrayerStatus,
  RawatibKey
} from '../types';
import { parseDateKey } from '../utils/dateUtils';
import { formatHijriDate } from '../utils/hijriDate';
import {
  OBLIGATORY_PRAYER_KEYS,
  OBLIGATORY_PRAYERS,
  countCompletedPrayers,
  createEmptySalahLog
} from '../utils/salahUtils';
import { Dialog } from './ui/Dialog';
import { RawatibStrip } from './RawatibStrip';

interface SalahModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateKey: string;
  salahLog: DailySalahLog;
  onUpdateSalah: (dateKey: string, updatedLog: DailySalahLog) => void;
  onAddQazaToBank?: (prayer: ObligatoryPrayerKey, dateKey: string) => void;
}

const STATUS_OPTIONS: ReadonlyArray<{
  key: LoggedPrayerStatus;
  label: string;
  activeClass: string;
}> = [
  { key: 'jamaah', label: "Jama'ah", activeClass: 'bg-ink text-canvas border-ink' },
  { key: 'completed', label: 'On Time', activeClass: 'bg-accent text-accent-ink border-accent' },
  { key: 'late', label: 'Late', activeClass: 'bg-tone text-ink border-rule-strong' },
  { key: 'missed', label: 'Missed', activeClass: 'bg-missed text-missed-ink border-missed' },
  { key: 'excused', label: 'Excused', activeClass: 'bg-tone text-ink border-rule-strong' }
];

export const SalahModal: React.FC<SalahModalProps> = ({
  isOpen,
  onClose,
  dateKey,
  salahLog,
  onUpdateSalah,
  onAddQazaToBank
}) => {
  const titleId = useId();
  const currentLog = salahLog || createEmptySalahLog();
  const dateObj = parseDateKey(dateKey);
  const hijriDate = formatHijriDate(dateObj);
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const setPrayerStatus = (prayer: ObligatoryPrayerKey, status: PrayerStatus) => {
    const nextStatus = currentLog[prayer] === status ? 'unlogged' : status;
    onUpdateSalah(dateKey, {
      ...currentLog,
      [prayer]: nextStatus
    });
  };

  const markAll = (status: PrayerStatus) => {
    onUpdateSalah(dateKey, {
      ...currentLog,
      fajr: status,
      dhuhr: status,
      asr: status,
      maghrib: status,
      isha: status
    });
  };

  const toggleRawatib = (key: RawatibKey) => {
    onUpdateSalah(dateKey, {
      ...currentLog,
      rawatib: {
        ...(currentLog.rawatib || {}),
        [key]: !currentLog.rawatib?.[key]
      }
    });
  };

  const completedCount = countCompletedPrayers(currentLog);
  const jamaahCount = OBLIGATORY_PRAYER_KEYS.filter(k => currentLog[k] === 'jamaah').length;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} maxWidthClass="max-w-xl">
      {/* Header */}
      <div className="px-6 py-5 border-b border-rule flex items-start justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h3 id={titleId} className="text-base font-medium text-ink">
              Daily Salah
            </h3>
            <span className="font-arabic text-base text-ink-muted leading-none">الصلاة</span>
          </div>
          <p className="font-mono text-xs text-ink-muted mt-1 tabular-nums">
            {formattedDate}
            {hijriDate ? ` · ${hijriDate}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Salah dialog"
          className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-subtle transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Set Bar */}
      <div className="px-6 py-2.5 bg-surface-subtle/60 border-b border-rule flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-ink-muted font-medium">Quick Set</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => markAll('jamaah')}
            className="px-2.5 py-1 rounded-md border border-rule bg-surface hover:bg-ink hover:text-canvas hover:border-ink text-ink font-medium transition-colors"
          >
            All Jama&apos;ah
          </button>
          <button
            type="button"
            onClick={() => markAll('completed')}
            className="px-2.5 py-1 rounded-md bg-accent-soft hover:bg-accent hover:text-accent-ink text-accent font-medium transition-colors"
          >
            All On Time
          </button>
          <button
            type="button"
            onClick={() => markAll('excused')}
            className="px-2.5 py-1 rounded-md border border-rule bg-surface hover:bg-tone text-ink-muted hover:text-ink font-medium transition-colors"
          >
            Excused Day
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 overflow-y-auto space-y-5">
        <div className="divide-y divide-rule">
          {OBLIGATORY_PRAYERS.map(({ key, label, arabic, fullRakats }) => {
            const currentStatus = currentLog[key] || 'unlogged';

            return (
              <div key={key} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-medium text-sm text-ink">{label}</span>
                    <span className="font-arabic text-base text-ink-muted leading-none">
                      {arabic}
                    </span>
                    <span className="text-[11px] text-ink-faint hidden sm:inline">
                      · {fullRakats}
                    </span>
                  </div>

                  {currentStatus === 'missed' && onAddQazaToBank && (
                    <button
                      type="button"
                      onClick={() => onAddQazaToBank(key, dateKey)}
                      className="text-[11px] font-medium text-missed hover:underline"
                    >
                      + Add to Qaza
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {STATUS_OPTIONS.map(opt => {
                    const isSelected = currentStatus === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setPrayerStatus(key, opt.key)}
                        className={`py-2 px-1.5 min-h-[38px] touch-manipulation rounded-md text-[11px] font-medium border text-center transition-colors ${
                          isSelected
                            ? opt.activeClass
                            : 'bg-surface text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sunnah Rawatib & Nafl */}
        <div className="pt-4 border-t border-rule space-y-4">
          <RawatibStrip rawatib={currentLog.rawatib} onToggleSlot={toggleRawatib} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={Boolean(currentLog.tahajjud)}
              onClick={() =>
                onUpdateSalah(dateKey, { ...currentLog, tahajjud: !currentLog.tahajjud })
              }
              className={`p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
                currentLog.tahajjud
                  ? 'border-accent/40 bg-accent-soft text-accent'
                  : 'border-rule bg-surface text-ink-muted hover:border-rule-strong'
              }`}
            >
              <div>
                <div className="font-medium text-xs text-ink flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5" />
                  <span>Tahajjud (Qiyam al-Layl)</span>
                </div>
                <div className="text-[11px] text-ink-faint mt-0.5">Night prayer before Fajr</div>
              </div>
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded flex items-center justify-center border ${
                  currentLog.tahajjud
                    ? 'bg-accent border-accent text-accent-ink'
                    : 'border-rule-strong bg-surface-subtle'
                }`}
              >
                {currentLog.tahajjud && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={Boolean(currentLog.duha)}
              onClick={() =>
                onUpdateSalah(dateKey, { ...currentLog, duha: !currentLog.duha })
              }
              className={`p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
                currentLog.duha
                  ? 'border-accent/40 bg-accent-soft text-accent'
                  : 'border-rule bg-surface text-ink-muted hover:border-rule-strong'
              }`}
            >
              <div>
                <div className="font-medium text-xs text-ink flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Salāt al-Duha</span>
                </div>
                <div className="text-[11px] text-ink-faint mt-0.5">Forenoon voluntary prayer</div>
              </div>
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded flex items-center justify-center border ${
                  currentLog.duha
                    ? 'bg-accent border-accent text-accent-ink'
                    : 'border-rule-strong bg-surface-subtle'
                }`}
              >
                {currentLog.duha && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              </span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`salah-modal-note-${dateKey}`}
              className="block font-mono text-[10px] uppercase tracking-wider font-medium text-ink-faint"
            >
              Prayer Reflection / Note (Optional)
            </label>
            <input
              id={`salah-modal-note-${dateKey}`}
              type="text"
              value={currentLog.notes || ''}
              onChange={e =>
                onUpdateSalah(dateKey, {
                  ...currentLog,
                  notes: e.target.value
                })
              }
              placeholder="Note khushu', masjid visit, or what made prayer easier today..."
              className="w-full px-3.5 py-2 rounded-lg border border-rule bg-surface text-xs text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-surface-subtle/60 border-t border-rule flex items-center justify-between gap-3">
        <div className="font-mono text-xs text-ink-muted tabular-nums">
          <span>{completedCount}/5 prayers recorded</span>
          {jamaahCount > 0 && (
            <span className="hidden sm:inline text-ink ml-2">
              · {jamaahCount} in Jama&apos;ah
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink font-medium text-xs transition-all active:scale-[0.98]"
        >
          Done
        </button>
      </div>
    </Dialog>
  );
};
