import { describe, expect, it } from 'vitest';
import { PrayerSettings } from '../types';
import {
  calculateDailyPrayerTimes,
  formatPrayerTime,
  formatTimeRemaining,
  getLivePrayerStatus
} from './prayerTimes';

const MAKKAH_SETTINGS: PrayerSettings = {
  latitude: 21.4225,
  longitude: 39.8262,
  locationLabel: 'Makkah',
  method: 'UmmAlQura',
  madhab: 'shafi'
};

describe('prayerTimes (offline adhan engine)', () => {
  it('computes chronologically ordered daily prayer times for fixed coordinates', () => {
    const date = new Date(Date.UTC(2026, 11, 11, 12, 0, 0));
    const schedule = calculateDailyPrayerTimes(MAKKAH_SETTINGS, date);

    expect(schedule.fajr.getTime()).toBeLessThan(schedule.sunrise.getTime());
    expect(schedule.sunrise.getTime()).toBeLessThan(schedule.dhuhr.getTime());
    expect(schedule.dhuhr.getTime()).toBeLessThan(schedule.asr.getTime());
    expect(schedule.asr.getTime()).toBeLessThan(schedule.maghrib.getTime());
    expect(schedule.maghrib.getTime()).toBeLessThan(schedule.isha.getTime());
  });

  it('computes a later Asr time for Hanafi madhab than Shafi', () => {
    const date = new Date(Date.UTC(2026, 11, 11, 12, 0, 0));
    const shafi = calculateDailyPrayerTimes(MAKKAH_SETTINGS, date);
    const hanafi = calculateDailyPrayerTimes(
      { ...MAKKAH_SETTINGS, madhab: 'hanafi' },
      date
    );

    expect(hanafi.asr.getTime()).toBeGreaterThan(shafi.asr.getTime());
  });

  it('determines current prayer window and rolls over to tomorrow Fajr after Isha', () => {
    const date = new Date(Date.UTC(2026, 11, 11, 12, 0, 0));
    const schedule = calculateDailyPrayerTimes(MAKKAH_SETTINGS, date);

    const midDhuhr = new Date(schedule.dhuhr.getTime() + 15 * 60 * 1000);
    const liveMidday = getLivePrayerStatus(MAKKAH_SETTINGS, midDhuhr);
    expect(liveMidday.currentPrayer).toBe('dhuhr');
    expect(liveMidday.nextPrayer).toBe('asr');
    expect(liveMidday.isTomorrowFajr).toBe(false);

    const afterIsha = new Date(schedule.isha.getTime() + 30 * 60 * 1000);
    const liveNight = getLivePrayerStatus(MAKKAH_SETTINGS, afterIsha);
    expect(liveNight.currentPrayer).toBe('isha');
    expect(liveNight.nextPrayer).toBe('fajr');
    expect(liveNight.isTomorrowFajr).toBe(true);
    expect(liveNight.nextPrayerTime.getTime()).toBeGreaterThan(afterIsha.getTime());
  });

  it('formats remaining time cleanly', () => {
    const base = new Date(Date.UTC(2026, 11, 11, 10, 0, 0));
    expect(formatTimeRemaining(new Date(base.getTime() + 25 * 60000), base)).toBe('in 25m');
    expect(formatTimeRemaining(new Date(base.getTime() + 120 * 60000), base)).toBe('in 2h');
    expect(formatTimeRemaining(new Date(base.getTime() + 135 * 60000), base)).toBe('in 2h 15m');
  });

  it('falls back safely when formatPrayerTime receives an invalid timeZone', () => {
    const sample = new Date(Date.UTC(2026, 11, 11, 12, 30, 0));
    expect(() => formatPrayerTime(sample, 'Invalid/Zone')).not.toThrow();
    expect(formatPrayerTime(sample, 'Invalid/Zone')).toMatch(/\d{1,2}:\d{2}\s?(AM|PM)/);
  });
});
