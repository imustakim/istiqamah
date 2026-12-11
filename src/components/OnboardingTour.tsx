import React, { useId, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Compass,
  LayoutGrid,
  Plus,
  RotateCcw,
  ShieldCheck,
  X
} from 'lucide-react';
import { Habit } from '../types';
import { formatDateKey } from '../utils/dateUtils';
import { STARTER_HABIT_SUGGESTIONS } from '../utils/storage';
import { Dialog } from './ui/Dialog';

interface OnboardingTourProps {
  isOpen: boolean;
  existingHabitIds: ReadonlySet<string>;
  isFirstTimeSampleMode: boolean;
  onClose: () => void;
  onFinish: (selectedHabits: Habit[], openCreateCustomAfter?: boolean) => void;
  onClearSampleData: (selectedHabits: Habit[], openCreateCustomAfter?: boolean) => void;
  onOpenPrayerSettings: () => void;
}

const TOTAL_STEPS = 4;

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  isOpen,
  existingHabitIds,
  isFirstTimeSampleMode,
  onClose,
  onFinish,
  onClearSampleData,
  onOpenPrayerSettings
}) => {
  const titleId = useId();
  const [step, setStep] = useState(0);
  const [demoFajr, setDemoFajr] = useState<'unlogged' | 'prayed' | 'jamaah'>('unlogged');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  const toggleSuggestion = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const buildSelectedHabits = (): Habit[] => {
    const today = formatDateKey(new Date());
    return STARTER_HABIT_SUGGESTIONS.filter(item => selectedIds.includes(item.id)).map(item => ({
      ...item,
      createdAt: today
    }));
  };

  const handleComplete = (openCreateCustomAfter: boolean = false) => {
    onFinish(buildSelectedHabits(), openCreateCustomAfter);
  };

  const handleClearSample = (openCreateCustomAfter: boolean = false) => {
    onClearSampleData(buildSelectedHabits(), openCreateCustomAfter);
  };

  const availableSuggestions = isFirstTimeSampleMode
    ? STARTER_HABIT_SUGGESTIONS
    : STARTER_HABIT_SUGGESTIONS.filter(item => !existingHabitIds.has(item.id));

  return (
    <Dialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} maxWidthClass="max-w-lg">
      {/* Animated top progress bar */}
      <div className="h-[2px] w-full bg-rule overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Header */}
      <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-accent tabular-nums">
            Step {step + 1} / {TOTAL_STEPS}
          </span>
          <span className="text-rule-strong">·</span>
          <span className="font-arabic text-base text-ink-muted leading-none">استقامة</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-ink-faint hover:text-ink hover:bg-surface-subtle touch-manipulation transition-colors"
        >
          <span>Skip</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Step Body */}
      <div key={step} className="p-6 overflow-y-auto space-y-5 animate-step-enter">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <div className="flex items-baseline gap-2.5">
                <h2 id={titleId} className="text-lg font-medium tracking-tight text-ink">
                  Daily Salah Comes First
                </h2>
                <span className="font-arabic text-base text-ink-muted leading-none">
                  الصلاة
                </span>
              </div>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                Your five daily prayers lead every view on <span className="text-ink font-medium">Today</span>.
                Tap <span className="text-ink font-medium">Mark</span> for individual prayers,{' '}
                <span className="text-ink font-medium">J</span> for Jama&apos;ah, or open{' '}
                <span className="text-ink font-medium">Full log</span> for notes and Sunnah prayers.
                {isFirstTimeSampleMode && (
                  <>
                    {' '}
                    You&apos;re currently viewing sample data—we&apos;ll show how to clear it for
                    your own journal in Step 4.
                  </>
                )}
              </p>
            </div>

            {/* Interactive Mini Preview */}
            <div className="border border-rule rounded-lg p-3.5 bg-surface-subtle/45 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                Try tapping below
              </div>
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      demoFajr === 'unlogged' ? 'bg-rule-strong' : 'bg-accent'
                    }`}
                  />
                  <span className="text-sm font-medium text-ink">Fajr</span>
                  <span className="font-arabic text-sm text-ink-muted leading-none">الفجر</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={demoFajr !== 'unlogged'}
                    onClick={() =>
                      setDemoFajr(prev => (prev === 'unlogged' ? 'prayed' : 'unlogged'))
                    }
                    className={`h-9 px-2.5 rounded-md text-xs font-medium touch-manipulation inline-flex items-center gap-1 transition-all active:scale-[0.97] ${
                      demoFajr !== 'unlogged'
                        ? 'bg-accent text-accent-ink animate-check-pop'
                        : 'border border-rule bg-surface text-ink-muted hover:text-ink hover:border-rule-strong'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{demoFajr === 'unlogged' ? 'Mark' : 'Prayed'}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={demoFajr === 'jamaah'}
                    onClick={() =>
                      setDemoFajr(prev => (prev === 'jamaah' ? 'prayed' : 'jamaah'))
                    }
                    className={`w-9 h-9 rounded-md text-xs font-mono font-medium touch-manipulation inline-flex items-center justify-center transition-all active:scale-[0.97] ${
                      demoFajr === 'jamaah'
                        ? 'bg-ink text-canvas animate-check-pop'
                        : 'border border-rule bg-surface text-ink-muted hover:text-ink hover:border-rule-strong'
                    }`}
                  >
                    J
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-ink-faint">
                Want live Fajr–Isha times calculated locally?
              </span>
              <button
                type="button"
                onClick={onOpenPrayerSettings}
                className="text-xs font-medium text-accent hover:underline shrink-0 touch-manipulation"
              >
                Set offline prayer times
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <div className="flex items-baseline gap-2.5">
                <h2 id={titleId} className="text-lg font-medium tracking-tight text-ink">
                  Add Habits at Your Pace
                </h2>
                <span className="font-arabic text-base text-ink-muted leading-none">
                  مداومة
                </span>
              </div>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                {isFirstTimeSampleMode ? (
                  <>
                    When you clear the sample data, you can bring along any starter habits below—or
                    start with only Daily Salah and create your own.
                  </>
                ) : (
                  <>
                    Start small and stay consistent. Pick any optional habits below to begin with,
                    or leave everything blank and create your own whenever you&apos;re ready.
                  </>
                )}
              </p>
            </div>

            {availableSuggestions.length > 0 ? (
              <div className="border-y border-rule divide-y divide-rule">
                {availableSuggestions.map(item => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleSuggestion(item.id)}
                      className="w-full py-3 px-1 text-left flex items-center justify-between gap-3 touch-manipulation hover:bg-surface-subtle/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                            isSelected
                              ? 'bg-accent border-accent text-accent-ink animate-check-pop'
                              : 'border-rule-strong bg-surface'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-ink truncate">{item.name}</div>
                          <div className="text-[11px] text-ink-faint truncate">
                            {item.category} · {item.description}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-ink-muted py-3 border-y border-rule">
                Your habits are already set up — you can add more anytime with &ldquo;+ New habit&rdquo;.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 id={titleId} className="text-lg font-medium tracking-tight text-ink">
                Explore When You Need It
              </h2>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                Istiqāmah stays quiet on <span className="text-ink font-medium">Today</span>, with
                three deeper views ready in your navigation bar
                {isFirstTimeSampleMode
                  ? '—all preloaded with sample entries so you can preview a full month before starting fresh:'
                  : ' whenever helpful:'}
              </p>
            </div>

            <div className="border-y border-rule divide-y divide-rule text-xs">
              <div className="py-3 flex items-start gap-3">
                <LayoutGrid className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-ink">Journal</div>
                  <p className="text-ink-muted mt-0.5 leading-relaxed">
                    Clean weekly strips and full-month calendars per habit, plus reordering and
                    non-destructive archiving.
                  </p>
                </div>
              </div>

              <div className="py-3 flex items-start gap-3">
                <Compass className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-ink">Salah</div>
                  <p className="text-ink-muted mt-0.5 leading-relaxed">
                    Sunnah Rawatib, Tahajjud &amp; Duha, Make-Up Prayers (Qaza), Sunnah fasting with
                    Hijri cues, and Compassionate Pause Mode.
                  </p>
                </div>
              </div>

              <div className="py-3 flex items-start gap-3">
                <BarChart3 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-ink">Reflection</div>
                  <p className="text-ink-muted mt-0.5 leading-relaxed">
                    Monthly Mudāwamah, per-prayer consistency breakdown, and your 52-week
                    continuity heatmap.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
                <h2 id={titleId} className="text-lg font-medium tracking-tight text-ink">
                  {isFirstTimeSampleMode
                    ? 'Ready for Your Own Journal'
                    : 'Private, Offline & Yours'}
                </h2>
              </div>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                Everything you log — prayers, private Muhasabah reflections, Qaza counts, and
                location preferences — stays locally in this device&apos;s storage.
              </p>
            </div>

            {isFirstTimeSampleMode ? (
              <div className="p-3.5 rounded-lg bg-accent-soft border border-accent/35 text-xs space-y-2">
                <div className="flex items-center gap-2 text-ink font-medium">
                  <RotateCcw className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>Clear sample data to begin with a clean slate</span>
                </div>
                <p className="text-ink-muted leading-relaxed">
                  You&apos;re currently viewing sample data across Today, Journal, Salah, and
                  Reflection. Tap{' '}
                  <span className="text-ink font-medium">Clear sample data &amp; start fresh</span>{' '}
                  below to wipe the sample history and keep only Daily Salah
                  {selectedIds.length > 0
                    ? ` plus your ${selectedIds.length} selected ${
                        selectedIds.length === 1 ? 'habit' : 'habits'
                      }.`
                    : '.'}{' '}
                  If you explore longer first, you can clear anytime via{' '}
                  <span className="text-ink font-medium">··· → Clear &amp; Start Fresh</span>.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-surface-subtle/60 border border-rule text-xs text-ink-muted space-y-1.5">
                <p>
                  You can export JSON backups, import data, or wipe everything cleanly via{' '}
                  <span className="text-ink font-medium">··· → Clear &amp; Start Fresh</span>,
                  and revisit this guide anytime via{' '}
                  <span className="text-ink font-medium">Quick Tour</span>.
                </p>
                {selectedIds.length > 0 && (
                  <p className="text-accent font-medium pt-1">
                    Ready to add {selectedIds.length}{' '}
                    {selectedIds.length === 1 ? 'selected habit' : 'selected habits'} to Today.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="px-6 py-4 bg-surface-subtle/60 border-t border-rule flex flex-wrap items-center justify-between gap-2">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(prev => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rule bg-surface text-ink-muted hover:text-ink text-xs font-medium touch-manipulation transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg text-ink-faint hover:text-ink text-xs font-medium touch-manipulation transition-colors"
          >
            Skip for now
          </button>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              onClick={() => setStep(prev => Math.min(TOTAL_STEPS - 1, prev + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium touch-manipulation transition-all active:scale-[0.98]"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : isFirstTimeSampleMode ? (
            <>
              <button
                type="button"
                onClick={() => handleComplete(false)}
                className="px-3 py-2 rounded-lg text-ink-faint hover:text-ink text-xs font-medium touch-manipulation transition-colors"
              >
                Keep exploring
              </button>
              <button
                type="button"
                onClick={() => handleClearSample(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rule-strong bg-surface hover:border-ink text-ink text-xs font-medium touch-manipulation transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Clear &amp; create my own</span>
              </button>
              <button
                type="button"
                onClick={() => handleClearSample(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium touch-manipulation transition-all active:scale-[0.98]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {selectedIds.length > 0
                    ? `Clear sample & add ${selectedIds.length}`
                    : 'Clear sample data & start fresh'}
                </span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleComplete(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rule-strong bg-surface hover:border-ink text-ink text-xs font-medium touch-manipulation transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create my own</span>
              </button>
              <button
                type="button"
                onClick={() => handleComplete(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium touch-manipulation transition-all active:scale-[0.98]"
              >
                <span>
                  {selectedIds.length > 0
                    ? `Add ${selectedIds.length} & begin`
                    : 'Start with Salah'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
};
