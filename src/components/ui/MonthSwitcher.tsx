import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTodayKey } from '../../hooks/useTodayKey';
import { getMonthName } from '../../utils/dateUtils';
import { formatHijriMonthRange } from '../../utils/hijriDate';

interface MonthSwitcherProps {
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number, year: number) => void;
}

export const MonthSwitcher: React.FC<MonthSwitcherProps> = ({
  selectedMonth,
  selectedYear,
  onMonthChange
}) => {
  const { now: today } = useTodayKey();
  const isCurrentMonth =
    today.getMonth() === selectedMonth && today.getFullYear() === selectedYear;
  const hijriRange = formatHijriMonthRange(selectedYear, selectedMonth);

  const handlePrev = () => {
    if (selectedMonth === 0) {
      onMonthChange(11, selectedYear - 1);
    } else {
      onMonthChange(selectedMonth - 1, selectedYear);
    }
  };

  const handleNext = () => {
    if (selectedMonth === 11) {
      onMonthChange(0, selectedYear + 1);
    } else {
      onMonthChange(selectedMonth + 1, selectedYear);
    }
  };

  const handleToday = () => {
    const now = new Date();
    onMonthChange(now.getMonth(), now.getFullYear());
  };

  return (
    <div className="flex flex-wrap items-baseline gap-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous month"
          className="w-9 h-9 rounded-md border border-rule bg-surface/60 hover:bg-surface-hover hover:border-rule-strong text-ink-muted hover:text-ink flex items-center justify-center touch-manipulation transition-colors active:scale-[0.97]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-ink px-1.5 tabular-nums">
          {getMonthName(selectedMonth)} {selectedYear}
        </h2>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next month"
          className="w-9 h-9 rounded-md border border-rule bg-surface/60 hover:bg-surface-hover hover:border-rule-strong text-ink-muted hover:text-ink flex items-center justify-center touch-manipulation transition-colors active:scale-[0.97]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {hijriRange && (
        <span className="font-mono text-xs text-ink-faint tabular-nums">
          {hijriRange}
        </span>
      )}

      {!isCurrentMonth && (
        <button
          type="button"
          onClick={handleToday}
          className="text-xs font-medium text-accent hover:text-accent-hover px-2 py-0.5 rounded bg-accent-soft transition-colors"
        >
          Today
        </button>
      )}
    </div>
  );
};
