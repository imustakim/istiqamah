import React from 'react';
import { HeatmapDayCell } from '../utils/dateUtils';

interface YearlyHeatmapProps {
  cells: readonly HeatmapDayCell[];
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getIntensityClass(cell: HeatmapDayCell): string {
  if (cell.isFuture) return 'bg-transparent border border-dashed border-rule/45';
  if (cell.completedCount === 0) return 'bg-surface-subtle';
  if (cell.rate >= 95) return 'bg-accent';
  if (cell.rate >= 70) return 'bg-accent/70';
  if (cell.rate >= 40) return 'bg-accent/40';
  return 'bg-accent-soft border border-accent/25';
}

export const YearlyHeatmap: React.FC<YearlyHeatmapProps> = ({ cells }) => {
  const weeks: HeatmapDayCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const loggedDays = cells.filter(c => !c.isFuture && c.completedCount > 0).length;
  const strongDays = cells.filter(c => !c.isFuture && c.rate >= 80).length;

  const monthLabels = weeks.map((week, idx) => {
    const first = week[0];
    if (!first) return '';
    const yearShort = `'${first.dateKey.slice(2, 4)}`;
    if (idx === 0) {
      const nextMonthSoon = weeks
        .slice(1, 4)
        .some(w => w[0] && w[0].monthIndex !== first.monthIndex);
      return nextMonthSoon ? '' : `${MONTH_SHORT[first.monthIndex]} ${yearShort}`;
    }
    const prev = weeks[idx - 1]?.[0];
    if (prev && prev.monthIndex !== first.monthIndex) {
      return first.monthIndex === 0
        ? `${MONTH_SHORT[first.monthIndex]} ${yearShort}`
        : MONTH_SHORT[first.monthIndex];
    }
    return '';
  });

  return (
    <section
      aria-label="52-week Mudawamah heatmap"
      className="py-8 border-b border-rule space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h3 className="text-base font-medium text-ink">
              52-Week Mudāwamah
            </h3>
            <span className="font-arabic text-base text-ink-muted leading-none">
              مداومة
            </span>
          </div>
          <p className="font-mono text-xs text-ink-muted mt-0.5 tabular-nums">
            {loggedDays} active days · {strongDays} days at 80%+ consistency
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-ink-faint">
          <span>Quiet</span>
          <span className="w-2.5 h-2.5 rounded-[2px] bg-surface-subtle" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-accent-soft border border-accent/25" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-accent/40" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-accent/70" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-accent" />
          <span>Consistent</span>
        </div>
      </div>

      <div className="overflow-x-auto overscroll-x-contain pb-1">
        <div className="inline-flex flex-col gap-1.5 min-w-max">
          <div className="flex items-center gap-[3px] pl-7 font-mono text-[10px] text-ink-faint">
            {monthLabels.map((label, idx) => (
              <div key={idx} className="w-[11px] overflow-visible whitespace-nowrap">
                {label}
              </div>
            ))}
          </div>

          <div className="flex gap-1.5">
            <div className="grid grid-rows-7 gap-[3px] font-mono text-[9px] text-ink-faint pr-1 w-6 text-right leading-[11px]">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>

            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map(cell => (
                    <div
                      key={cell.dateKey}
                      title={
                        cell.isFuture
                          ? `${cell.dateKey} (upcoming)`
                          : `${cell.dateKey}: ${cell.completedCount}/${cell.totalCount} (${cell.rate}%)`
                      }
                      className={`w-[11px] h-[11px] rounded-[2px] transition-colors ${getIntensityClass(cell)} ${
                        cell.isToday ? 'ring-1 ring-ink ring-offset-1 ring-offset-canvas' : ''
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
