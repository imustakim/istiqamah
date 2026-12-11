import React, { useState } from 'react';
import {
  Plus, RotateCcw, ArrowDownRight, ArrowUpRight
} from 'lucide-react';
import { QazaBank, QazaPrayerKey } from '../types';
import { formatDateKey } from '../utils/dateUtils';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface QazaTrackerCardProps {
  qazaBank: QazaBank;
  onUpdateQazaBank: (bank: QazaBank) => void;
  onSoundTrigger?: () => void;
}

const QAZA_PRAYERS: ReadonlyArray<{
  key: QazaPrayerKey;
  label: string;
  arabic: string;
}> = [
  { key: 'fajr', label: 'Fajr', arabic: 'الفجر' },
  { key: 'dhuhr', label: 'Dhuhr', arabic: 'الظهر' },
  { key: 'asr', label: 'Asr', arabic: 'العصر' },
  { key: 'maghrib', label: 'Maghrib', arabic: 'المغرب' },
  { key: 'isha', label: 'Isha', arabic: 'العشاء' },
  { key: 'witr', label: 'Witr', arabic: 'الوتر' }
];

export const QazaTrackerCard: React.FC<QazaTrackerCardProps> = ({
  qazaBank,
  onUpdateQazaBank,
  onSoundTrigger
}) => {
  const [activeTab, setActiveTab] = useState<'bank' | 'history'>('bank');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const totalOutstanding =
    qazaBank.fajr +
    qazaBank.dhuhr +
    qazaBank.asr +
    qazaBank.maghrib +
    qazaBank.isha +
    (qazaBank.witr || 0);

  const handleAdjust = (prayer: QazaPrayerKey, amount: number) => {
    const current = qazaBank[prayer] || 0;
    const nextVal = Math.max(0, current + amount);
    if (nextVal === current) return;

    const isRepaid = amount < 0;
    const countChange = Math.abs(amount);

    const newHistory = [
      {
        date: formatDateKey(new Date()),
        prayer,
        type: isRepaid ? ('repaid' as const) : ('added' as const),
        count: countChange
      },
      ...(qazaBank.history || []).slice(0, 19)
    ];

    onUpdateQazaBank({
      ...qazaBank,
      [prayer]: nextVal,
      history: newHistory
    });

    if (onSoundTrigger && isRepaid) {
      onSoundTrigger();
    }
  };

  const handleConfirmResetBank = () => {
    onUpdateQazaBank({
      fajr: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
      witr: 0,
      history: []
    });
  };

  return (
    <>
      <section aria-label="Make-up prayers" className="border-t border-rule pt-8 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h3 className="text-lg font-medium tracking-tight text-ink">
                Make-Up Prayers (Qaza)
              </h3>
              <span className="font-arabic text-base text-ink-muted leading-none">
                قضاء الصلوات
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-1">
              Make up missed obligatory prayers steadily until your count reaches zero.
            </p>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-ink-faint">
                Remaining
              </div>
              <div className="text-2xl font-medium text-ink leading-tight">
                {totalOutstanding}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              aria-label="Reset Qaza counts to zero"
              title="Reset Qaza counts"
              className="p-2 rounded-lg border border-rule text-ink-faint hover:text-missed hover:border-missed/50 hover:bg-missed-soft transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-4 border-b border-rule text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('bank')}
              className={`pb-2 font-medium border-b-2 -mb-px transition-colors ${
                activeTab === 'bank'
                  ? 'border-accent text-ink'
                  : 'border-transparent text-ink-faint hover:text-ink-muted'
              }`}
            >
              Prayer By Prayer
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`pb-2 font-medium border-b-2 -mb-px transition-colors font-mono tabular-nums ${
                activeTab === 'history'
                  ? 'border-accent text-ink'
                  : 'border-transparent text-ink-faint hover:text-ink-muted'
              }`}
            >
              History ({qazaBank.history?.length || 0})
            </button>
          </div>

          <p className="text-xs text-ink-faint">
            Tap &ldquo;-1&rdquo; each time you make up a prayer
          </p>
        </div>

        {activeTab === 'bank' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-rule border border-rule rounded-lg overflow-hidden">
            {QAZA_PRAYERS.map(({ key, label, arabic }) => {
              const count = qazaBank[key] || 0;
              const isZero = count === 0;

              return (
                <div
                  key={key}
                  className={`p-4 flex flex-col justify-between gap-3 ${
                    isZero ? 'bg-surface-subtle/80' : 'bg-canvas'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="font-medium text-xs text-ink">{label}</span>
                      <span className="font-arabic text-sm text-ink-muted leading-none">
                        {arabic}
                      </span>
                    </div>

                    <div className="my-3 font-mono tabular-nums">
                      <span className="text-2xl font-medium text-ink leading-none">
                        {count}
                      </span>
                      <span className="block text-[10px] font-sans text-ink-faint mt-1">
                        {isZero ? 'Complete' : 'remaining'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-rule/80">
                    <button
                      type="button"
                      onClick={() => handleAdjust(key, -1)}
                      disabled={isZero}
                      className={`w-full py-1.5 px-2 min-h-[36px] touch-manipulation rounded-md text-xs font-medium transition-all active:scale-[0.98] ${
                        isZero
                          ? 'bg-surface-subtle text-ink-faint cursor-not-allowed'
                          : 'bg-accent hover:bg-accent-hover text-accent-ink'
                      }`}
                    >
                      -1 Made Up
                    </button>

                    <div className="flex items-center gap-1 font-mono tabular-nums">
                      <button
                        type="button"
                        onClick={() => handleAdjust(key, 1)}
                        className="flex-1 py-1.5 px-1 min-h-[34px] touch-manipulation rounded border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-[11px] inline-flex items-center justify-center gap-0.5 transition-colors"
                        title="Add 1 missed prayer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjust(key, 5)}
                        className="py-1.5 px-2 min-h-[34px] touch-manipulation rounded border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-[11px] transition-colors"
                        title="Add 5 missed prayers"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjust(key, -5)}
                        disabled={count < 5}
                        className="py-1.5 px-2 min-h-[34px] touch-manipulation rounded border border-rule bg-surface/60 hover:border-rule-strong text-ink-muted hover:text-ink text-[11px] disabled:opacity-35 transition-colors"
                        title="Mark 5 prayers made up"
                      >
                        -5
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-rule max-h-64 overflow-y-auto pr-1">
            {!qazaBank.history || qazaBank.history.length === 0 ? (
              <div className="text-center py-8 text-xs text-ink-faint">
                No Qaza activity recorded yet.
              </div>
            ) : (
              qazaBank.history.map((item, idx) => (
                <div
                  key={`${item.date}-${item.prayer}-${idx}`}
                  className="py-2.5 flex items-center justify-between text-xs font-mono tabular-nums"
                >
                  <div className="flex items-center gap-2.5 font-sans">
                    <span
                      className={`p-1 rounded ${
                        item.type === 'repaid'
                          ? 'bg-accent-soft text-accent'
                          : 'bg-missed-soft text-missed'
                      }`}
                    >
                      {item.type === 'repaid' ? (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div>
                      <span className="font-medium capitalize text-ink">{item.prayer}</span>{' '}
                      <span className="text-ink-muted">
                        · {item.type === 'repaid' ? 'Made up' : 'Added'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-medium ${
                        item.type === 'repaid' ? 'text-accent' : 'text-missed'
                      }`}
                    >
                      {item.type === 'repaid' ? `-${item.count}` : `+${item.count}`}
                    </span>
                    <span className="text-ink-faint">{item.date}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        title="Reset Qaza counts to zero?"
        description="This clears all remaining Qaza prayer counts and your Qaza history."
        confirmLabel="Reset Qaza"
        tone="danger"
        onConfirm={handleConfirmResetBank}
        onCancel={() => setIsResetConfirmOpen(false)}
      />
    </>
  );
};
