import React from 'react';
import { DailyReflection, ReflectionState } from '../types';

interface MuhasabahCardProps {
  dateKey: string;
  reflection?: DailyReflection;
  onSaveReflection: (dateKey: string, reflection: DailyReflection | null) => void;
}

const REFLECTION_STATES: ReadonlyArray<{ key: ReflectionState; label: string }> = [
  { key: 'grateful', label: 'Grateful' },
  { key: 'peaceful', label: 'Peaceful' },
  { key: 'focused', label: 'Focused' },
  { key: 'striving', label: 'Striving' },
  { key: 'tired', label: 'Tired' }
];

export const MuhasabahCard: React.FC<MuhasabahCardProps> = ({
  dateKey,
  reflection,
  onSaveReflection
}) => {
  const note = reflection?.note ?? '';
  const selectedState = reflection?.state;

  const updateReflection = (nextNote: string, nextState: ReflectionState | undefined) => {
    if (!nextNote.trim() && !nextState) {
      onSaveReflection(dateKey, null);
      return;
    }
    onSaveReflection(dateKey, {
      note: nextNote,
      state: nextState,
      updatedAt: new Date().toISOString()
    });
  };

  return (
    <section
      aria-label="Evening Muhasabah reflection"
      className="border-t border-rule pt-6 space-y-3.5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-medium text-ink">Muhasabah</h3>
          <span className="font-arabic text-sm text-ink-muted leading-none">محاسبة</span>
        </div>

        {(note.trim() || selectedState) && (
          <span className="font-mono text-[11px] text-accent">Saved</span>
        )}
      </div>

      {/* Heart State Chips */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Heart state">
        {REFLECTION_STATES.map(({ key, label }) => {
          const isSelected = selectedState === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => updateReflection(note, isSelected ? undefined : key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors min-h-[32px] ${
                isSelected
                  ? 'bg-accent text-accent-ink border-accent'
                  : 'bg-transparent text-ink-muted border-rule hover:border-rule-strong hover:text-ink'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Freeform Reflection */}
      <div>
        <label htmlFor={`muhasabah-note-${dateKey}`} className="sr-only">
          Daily reflection note
        </label>
        <textarea
          id={`muhasabah-note-${dateKey}`}
          rows={3}
          value={note}
          onChange={e => updateReflection(e.target.value, selectedState)}
          placeholder="Quiet evening reflection — what went well today, and what deserves gentleness tomorrow..."
          className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface/60 text-sm text-ink placeholder:text-ink-faint leading-relaxed resize-y focus:outline-none focus:bg-surface focus:border-accent transition-colors"
        />
      </div>
    </section>
  );
};
