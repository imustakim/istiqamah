import { describe, expect, it } from 'vitest';
import { formatHijriDate, getHijriDayOfMonth, getSunnahFastingCue } from './hijriDate';

describe('hijriDate & Sunnah fasting cues', () => {
  it('formats Hijri date and extracts a valid day of month (1..30)', () => {
    const date = new Date(2026, 11, 11);
    const formatted = formatHijriDate(date);
    const hijriDay = getHijriDayOfMonth(date);

    expect(formatted).toBeTruthy();
    expect(hijriDay).not.toBeNull();
    expect(hijriDay!).toBeGreaterThanOrEqual(1);
    expect(hijriDay!).toBeLessThanOrEqual(30);
  });

  it('flags Mondays and Thursdays as Sunnah fasting days', () => {
    // 2026-12-07 is Monday, 2026-12-10 is Thursday, 2026-12-08 is Tuesday
    const mondayCue = getSunnahFastingCue(new Date(2026, 11, 7));
    const thursdayCue = getSunnahFastingCue(new Date(2026, 11, 10));

    expect(mondayCue.isSunnahDay).toBe(true);
    expect(mondayCue.labels).toContain('Monday Sunnah');
    expect(thursdayCue.isSunnahDay).toBe(true);
    expect(thursdayCue.labels).toContain('Thursday Sunnah');
  });

  it('detects Ayyam al-Baid (13th, 14th, 15th) across a 30-day window', () => {
    const whiteDays: number[] = [];
    for (let d = 1; d <= 30; d++) {
      const cue = getSunnahFastingCue(new Date(2026, 11, d));
      if (cue.isAyyamAlBaid && cue.hijriDay !== null) {
        whiteDays.push(cue.hijriDay);
      }
    }
    expect(whiteDays).toEqual([13, 14, 15]);
  });
});
