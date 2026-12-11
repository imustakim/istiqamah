import React from 'react';
import { Check } from 'lucide-react';
import { RawatibKey, RawatibLog } from '../types';
import { RAWATIB_SLOTS } from '../utils/salahUtils';

interface RawatibStripProps {
  rawatib?: RawatibLog;
  onToggleSlot: (key: RawatibKey) => void;
}

export const RawatibStrip: React.FC<RawatibStripProps> = ({ rawatib, onToggleSlot }) => {
  const completedRakats = RAWATIB_SLOTS.reduce(
    (sum, slot) => sum + (rawatib?.[slot.key] ? slot.rakats : 0),
    0
  );
  const allTwelveDone = completedRakats === 12;

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-ink-faint">
          Sunnah Rawatib · 12 Rak&apos;ahs
        </span>
        <span
          className={`font-mono text-xs tabular-nums ${
            allTwelveDone ? 'text-accent font-medium' : 'text-ink-muted'
          }`}
        >
          {completedRakats}/12
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {RAWATIB_SLOTS.map(slot => {
          const checked = Boolean(rawatib?.[slot.key]);
          return (
            <button
              key={slot.key}
              type="button"
              aria-pressed={checked}
              onClick={() => onToggleSlot(slot.key)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-2 transition-colors min-h-[34px] ${
                checked
                  ? allTwelveDone
                    ? 'bg-ink text-canvas border-ink'
                    : 'bg-accent-soft border-accent/40 text-accent'
                  : 'bg-surface/60 border-rule text-ink-muted hover:border-rule-strong hover:text-ink'
              }`}
            >
              <span className="whitespace-nowrap">{slot.shortLabel}</span>
              <span
                aria-hidden="true"
                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                  checked
                    ? allTwelveDone
                      ? 'bg-canvas text-ink border-canvas'
                      : 'bg-accent border-accent text-accent-ink'
                    : 'border-rule-strong bg-surface-subtle'
                }`}
              >
                {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
