import React, { useId, useState } from 'react';
import { Shield, Play, Pause, Trash2, X } from 'lucide-react';
import { PausePeriod, PauseReason } from '../types';
import { PAUSE_REASON_LABELS, getActivePause } from '../utils/salahUtils';
import { formatDateKey } from '../utils/dateUtils';
import { Dialog } from './ui/Dialog';

interface PauseModeCardProps {
  pausePeriods: readonly PausePeriod[];
  onStartPause: (reason: PauseReason, protectSpiritualHabits: boolean, startDate: string) => void;
  onEndPause: (pauseId: string) => void;
  onDeletePause: (pauseId: string) => void;
}

const REASONS: readonly PauseReason[] = ['exemption', 'travel', 'illness', 'other'];

export const PauseModeCard: React.FC<PauseModeCardProps> = ({
  pausePeriods,
  onStartPause,
  onEndPause,
  onDeletePause
}) => {
  const titleId = useId();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reason, setReason] = useState<PauseReason>('exemption');
  const [protectSpiritual, setProtectSpiritual] = useState(true);
  const [startDate, setStartDate] = useState(() => formatDateKey(new Date()));

  const activePause = getActivePause(pausePeriods);
  const pastPauses = pausePeriods.filter(p => Boolean(p.endDate)).slice(0, 4);

  const handleConfirmStart = (e: React.FormEvent) => {
    e.preventDefault();
    onStartPause(reason, protectSpiritual, startDate);
    setIsModalOpen(false);
  };

  return (
    <>
      <section
        aria-label="Compassionate Pause Mode"
        className={`border-b border-rule py-4 transition-colors ${
          activePause ? 'bg-tone/60 px-4 rounded-lg border border-rule-strong' : ''
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Shield
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                activePause ? 'text-ink' : 'text-ink-faint'
              }`}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-medium text-ink">
                  {activePause ? 'Pause Mode Active' : 'Excused / Pause Mode'}
                </h3>
                {activePause && (
                  <span className="text-xs text-ink-muted">
                    · {PAUSE_REASON_LABELS[activePause.reason]}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                {activePause
                  ? activePause.reason === 'exemption'
                    ? `Started ${activePause.startDate}. Salah days are marked excused automatically${
                        activePause.protectSpiritualHabits
                          ? ' and Spiritual habit streaks are protected'
                          : ''
                      } until you resume.`
                    : `Started ${activePause.startDate}. Salah and streak metrics stay protected${
                        activePause.protectSpiritualHabits
                          ? ' along with Spiritual habit streaks'
                          : ''
                      } until you resume.`
                  : 'Protect streaks during menstruation/postnatal exemption, travel, or recovery.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activePause ? (
              <button
                type="button"
                onClick={() => onEndPause(activePause.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-canvas hover:opacity-90 text-xs font-medium transition-all active:scale-[0.98]"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Resume</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStartDate(formatDateKey(new Date()));
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rule bg-surface/60 hover:border-rule-strong hover:text-ink text-ink-muted text-xs font-medium transition-colors"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Start Pause</span>
              </button>
            )}
          </div>
        </div>

        {pastPauses.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-rule/70 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-ink-faint">Recent pauses:</span>
            {pastPauses.map(period => (
              <span
                key={period.id}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface-subtle text-[11px] text-ink-muted font-mono tabular-nums"
              >
                <span className="font-sans">
                  {PAUSE_REASON_LABELS[period.reason]} ({period.startDate}
                  {period.endDate && period.endDate !== period.startDate ? ` → ${period.endDate}` : ''})
                </span>
                <button
                  type="button"
                  onClick={() => onDeletePause(period.id)}
                  aria-label={`Remove pause starting ${period.startDate}`}
                  className="text-ink-faint hover:text-missed transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <Dialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        labelledBy={titleId}
        maxWidthClass="max-w-md"
      >
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-3">
          <div>
            <h3 id={titleId} className="text-base font-medium text-ink">
              Start Excused / Pause Mode
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Streaks and monthly rates stay protected while paused.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            aria-label="Close pause dialog"
            className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmStart} className="p-6 space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">Reason</span>
            <div className="grid grid-cols-1 gap-1.5">
              {REASONS.map(r => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reason === r}
                  onClick={() => setReason(r)}
                  className={`px-3.5 py-2.5 rounded-lg border text-left text-xs font-medium transition-colors ${
                    reason === r
                      ? 'bg-accent-soft border-accent text-accent'
                      : 'bg-surface border-rule text-ink-muted hover:border-rule-strong hover:text-ink'
                  }`}
                >
                  {PAUSE_REASON_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="pause-start-date" className="block text-xs font-medium text-ink">
              Starting Date
            </label>
            <input
              id="pause-start-date"
              type="date"
              required
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-rule bg-surface text-ink text-sm font-mono tabular-nums focus:outline-none focus:border-accent"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={protectSpiritual}
              onChange={e => setProtectSpiritual(e.target.checked)}
              className="mt-0.5 accent-accent rounded"
            />
            <span>
              Also protect <strong className="text-ink font-medium">Spiritual</strong> habits (Quran recitation, Adhkar) while paused.
            </span>
          </label>

          <div className="pt-3 border-t border-rule flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-rule bg-surface text-ink-muted hover:text-ink text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover text-xs font-medium transition-all active:scale-[0.98]"
            >
              Activate Pause
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
};
