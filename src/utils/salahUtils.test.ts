import { describe, expect, it } from 'vitest';
import {
  OBLIGATORY_PRAYER_KEYS,
  countCompletedPrayers,
  countRawatibRakats,
  createEmptySalahLog,
  getActivePause,
  getPauseForDate,
  getPerPrayerBreakdown,
  hasLoggedObligatoryPrayer,
  isPrayerCompleted
} from './salahUtils';

describe('salahUtils', () => {
  it('defaults empty Salah logs to unlogged rather than missed', () => {
    const empty = createEmptySalahLog();
    OBLIGATORY_PRAYER_KEYS.forEach(key => {
      expect(empty[key]).toBe('unlogged');
    });
    expect(empty.tahajjud).toBe(false);
    expect(empty.duha).toBe(false);
    expect(countCompletedPrayers(empty)).toBe(0);
    expect(countRawatibRakats(empty)).toBe(0);
  });

  it('recognizes completed, jamaah, late, and excused as completed prayers', () => {
    expect(isPrayerCompleted('completed')).toBe(true);
    expect(isPrayerCompleted('jamaah')).toBe(true);
    expect(isPrayerCompleted('late')).toBe(true);
    expect(isPrayerCompleted('excused')).toBe(true);
    expect(isPrayerCompleted('missed')).toBe(false);
    expect(isPrayerCompleted('unlogged')).toBe(false);
    expect(isPrayerCompleted(undefined)).toBe(false);
  });

  it('counts completed prayers and Sunnah Rawatib rakahs accurately', () => {
    const log = {
      fajr: 'jamaah' as const,
      dhuhr: 'completed' as const,
      asr: 'late' as const,
      maghrib: 'excused' as const,
      isha: 'missed' as const,
      rawatib: {
        fajrBefore: true,
        dhuhrBefore: true,
        maghribAfter: true
      }
    };
    expect(countCompletedPrayers(log)).toBe(4);
    expect(countRawatibRakats(log)).toBe(8);
    expect(countCompletedPrayers(undefined)).toBe(0);
  });

  it('detects active and date-bounded pause periods accurately', () => {
    const pauses = [
      { id: 'p1', startDate: '2026-12-02', endDate: '2026-12-06', reason: 'exemption' as const, protectSpiritualHabits: true },
      { id: 'p2', startDate: '2026-12-10', reason: 'travel' as const, protectSpiritualHabits: false }
    ];
    expect(getPauseForDate(pauses, '2026-12-01')).toBeUndefined();
    expect(getPauseForDate(pauses, '2026-12-04')?.id).toBe('p1');
    expect(getPauseForDate(pauses, '2026-12-11')?.id).toBe('p2');
    expect(getActivePause(pauses)?.id).toBe('p2');
  });

  it('aggregates per-prayer diagnostic breakdown accurately', () => {
    const logs = {
      '2026-12-01': {
        fajr: 'missed' as const,
        dhuhr: 'jamaah' as const,
        asr: 'completed' as const,
        maghrib: 'late' as const,
        isha: 'excused' as const
      },
      '2026-12-02': {
        fajr: 'completed' as const,
        dhuhr: 'jamaah' as const,
        asr: 'completed' as const,
        maghrib: 'completed' as const,
        isha: 'completed' as const
      }
    };

    const rows = getPerPrayerBreakdown(logs, 2026, 11, new Date(2026, 11, 2));
    const fajr = rows.find(r => r.key === 'fajr')!;
    const dhuhr = rows.find(r => r.key === 'dhuhr')!;

    expect(fajr.logged).toBe(2);
    expect(fajr.missed).toBe(1);
    expect(fajr.completionRate).toBe(50);
    expect(dhuhr.jamaah).toBe(2);
    expect(dhuhr.jamaahRate).toBe(100);
  });

  it('excludes excused days from jamaahRate and detects unlogged vs logged obligatory prayers', () => {
    const noteOnly = { ...createEmptySalahLog(), notes: 'resting', tahajjud: true };
    expect(hasLoggedObligatoryPrayer(noteOnly)).toBe(false);
    expect(hasLoggedObligatoryPrayer({ ...noteOnly, fajr: 'completed' })).toBe(true);

    const rows = getPerPrayerBreakdown(
      {
        '2026-12-01': {
          fajr: 'jamaah',
          dhuhr: 'completed',
          asr: 'completed',
          maghrib: 'completed',
          isha: 'completed'
        },
        '2026-12-02': {
          fajr: 'excused',
          dhuhr: 'excused',
          asr: 'excused',
          maghrib: 'excused',
          isha: 'excused'
        }
      },
      2026,
      11,
      new Date(2026, 11, 2)
    );
    const fajr = rows.find(r => r.key === 'fajr')!;
    expect(fajr.completionRate).toBe(100);
    expect(fajr.jamaahRate).toBe(100);
  });
});
