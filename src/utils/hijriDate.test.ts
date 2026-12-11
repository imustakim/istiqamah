import { describe, expect, it } from 'vitest';
import {
  formatHijriDate,
  formatHijriMonthRange,
  getHijriDayOfMonth,
  getHijriParts,
  getSunnahFastingCue
} from './hijriDate';

describe('hijriDate & Sunnah fasting cues', () => {
  it('formats Hijri date and month range with explicit AH suffix and never BC/AD', () => {
    const date = new Date(2026, 11, 11);
    const formatted = formatHijriDate(date);
    const range = formatHijriMonthRange(2026, 11);
    const hijriDay = getHijriDayOfMonth(date);

    expect(formatted).toBeTruthy();
    expect(formatted).toMatch(/^\d{1,2} .+ \d{4} AH$/);
    expect(formatted).not.toMatch(/\b(BC|AD)\b/);

    expect(range).toBeTruthy();
    expect(range).toMatch(/AH$/);
    expect(range).not.toMatch(/\b(BC|AD)\b/);

    expect(hijriDay).not.toBeNull();
    expect(hijriDay!).toBeGreaterThanOrEqual(1);
    expect(hijriDay!).toBeLessThanOrEqual(30);
  });

  it('flags Mondays and Thursdays as Sunnah fasting days outside Ramadan and Eid', () => {
    // 2026-12-07 is Monday (Rajab 1448), 2026-12-10 is Thursday
    const mondayCue = getSunnahFastingCue(new Date(2026, 11, 7));
    const thursdayCue = getSunnahFastingCue(new Date(2026, 11, 10));

    expect(mondayCue.isSunnahDay).toBe(true);
    expect(mondayCue.labels).toContain('Monday Sunnah');
    expect(thursdayCue.isSunnahDay).toBe(true);
    expect(thursdayCue.labels).toContain('Thursday Sunnah');
  });

  it('detects Ayyam al-Bid (13th, 14th, 15th) across a non-Ramadan/non-Dhul-Hijjah month', () => {
    const whiteDays: number[] = [];
    for (let d = 1; d <= 30; d++) {
      const cue = getSunnahFastingCue(new Date(2026, 11, d));
      if (cue.isAyyamAlBid && cue.hijriDay !== null) {
        whiteDays.push(cue.hijriDay);
      }
    }
    expect(whiteDays).toEqual([13, 14, 15]);
  });

  it('excludes Ramadan, Eid, and Ayyam al-Tashriq (10-13 Dhul-Hijjah) from voluntary Sunnah cues', () => {
    let foundEidFitr = false;
    let foundEidAdha = false;
    let foundTashriq13 = false;
    let foundRamadan = false;

    const start = new Date(2026, 0, 1);
    for (let i = 0; i < 365; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const parts = getHijriParts(d);
      const cue = getSunnahFastingCue(d);
      if (!parts) continue;

      if (parts.month === 9) {
        foundRamadan = true;
        expect(cue.isRamadan).toBe(true);
        expect(cue.isSunnahDay).toBe(false);
        expect(cue.isAyyamAlBid).toBe(false);
      }

      if (parts.month === 10 && parts.day === 1) {
        foundEidFitr = true;
        expect(cue.isProhibitedDay).toBe(true);
        expect(cue.prohibitedReason).toBe('eid-al-fitr');
        expect(cue.isSunnahDay).toBe(false);
      }

      if (parts.month === 12 && parts.day === 10) {
        foundEidAdha = true;
        expect(cue.isProhibitedDay).toBe(true);
        expect(cue.prohibitedReason).toBe('eid-al-adha');
        expect(cue.isSunnahDay).toBe(false);
      }

      if (parts.month === 12 && parts.day === 13) {
        foundTashriq13 = true;
        expect(cue.isProhibitedDay).toBe(true);
        expect(cue.prohibitedReason).toBe('ayyam-al-tashriq');
        expect(cue.isAyyamAlBid).toBe(false);
        expect(cue.isSunnahDay).toBe(false);
      }
    }

    expect(foundRamadan).toBe(true);
    expect(foundEidFitr).toBe(true);
    expect(foundEidAdha).toBe(true);
    expect(foundTashriq13).toBe(true);
  });
});
