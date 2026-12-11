import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import {
  ObligatoryPrayerKey,
  PrayerCalculationMethodKey,
  PrayerMadhabKey,
  PrayerSettings
} from '../types';

export interface CityPreset {
  label: string;
  region: string;
  latitude: number;
  longitude: number;
  recommendedMethod: PrayerCalculationMethodKey;
  timeZone: string;
}

export interface CalculationMethodOption {
  key: PrayerCalculationMethodKey;
  label: string;
  shortLabel: string;
}

export interface DailyPrayerSchedule {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export interface LivePrayerStatus {
  schedule: DailyPrayerSchedule;
  currentPrayer: ObligatoryPrayerKey | null;
  nextPrayer: ObligatoryPrayerKey;
  nextPrayerTime: Date;
  isTomorrowFajr: boolean;
}

export const CALCULATION_METHODS: readonly CalculationMethodOption[] = [
  { key: 'MuslimWorldLeague', label: 'Muslim World League (MWL)', shortLabel: 'MWL' },
  { key: 'NorthAmerica', label: 'ISNA (North America)', shortLabel: 'ISNA' },
  { key: 'UmmAlQura', label: 'Umm al-Qura (Makkah)', shortLabel: 'Umm al-Qura' },
  { key: 'MoonsightingCommittee', label: 'Moonsighting Committee', shortLabel: 'Moonsighting' },
  { key: 'Egyptian', label: 'Egyptian General Authority', shortLabel: 'Egyptian' },
  { key: 'Karachi', label: 'University of Islamic Sciences, Karachi', shortLabel: 'Karachi' },
  { key: 'Dubai', label: 'Dubai / UAE', shortLabel: 'Dubai' },
  { key: 'Singapore', label: 'Singapore / MUIS', shortLabel: 'Singapore' },
  { key: 'Turkey', label: 'Diyanet (Turkey)', shortLabel: 'Diyanet' }
];

export const CITY_PRESETS: readonly CityPreset[] = [
  { label: 'Makkah', region: 'Saudi Arabia', latitude: 21.4225, longitude: 39.8262, recommendedMethod: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { label: 'Madinah', region: 'Saudi Arabia', latitude: 24.4672, longitude: 39.6112, recommendedMethod: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { label: 'London', region: 'UK', latitude: 51.5072, longitude: -0.1276, recommendedMethod: 'MoonsightingCommittee', timeZone: 'Europe/London' },
  { label: 'New York', region: 'USA', latitude: 40.7128, longitude: -74.006, recommendedMethod: 'NorthAmerica', timeZone: 'America/New_York' },
  { label: 'Toronto', region: 'Canada', latitude: 43.6532, longitude: -79.3832, recommendedMethod: 'NorthAmerica', timeZone: 'America/Toronto' },
  { label: 'Chicago', region: 'USA', latitude: 41.8781, longitude: -87.6298, recommendedMethod: 'NorthAmerica', timeZone: 'America/Chicago' },
  { label: 'Houston', region: 'USA', latitude: 29.7604, longitude: -95.3698, recommendedMethod: 'NorthAmerica', timeZone: 'America/Chicago' },
  { label: 'Los Angeles', region: 'USA', latitude: 34.0522, longitude: -118.2437, recommendedMethod: 'NorthAmerica', timeZone: 'America/Los_Angeles' },
  { label: 'Istanbul', region: 'Turkey', latitude: 41.0082, longitude: 28.9784, recommendedMethod: 'Turkey', timeZone: 'Europe/Istanbul' },
  { label: 'Cairo', region: 'Egypt', latitude: 30.0444, longitude: 31.2357, recommendedMethod: 'Egyptian', timeZone: 'Africa/Cairo' },
  { label: 'Dubai', region: 'UAE', latitude: 25.2048, longitude: 55.2708, recommendedMethod: 'Dubai', timeZone: 'Asia/Dubai' },
  { label: 'Riyadh', region: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753, recommendedMethod: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { label: 'Amman', region: 'Jordan', latitude: 31.9454, longitude: 35.9284, recommendedMethod: 'MuslimWorldLeague', timeZone: 'Asia/Amman' },
  { label: 'Casablanca', region: 'Morocco', latitude: 33.5731, longitude: -7.5898, recommendedMethod: 'MuslimWorldLeague', timeZone: 'Africa/Casablanca' },
  { label: 'Paris', region: 'France', latitude: 48.8566, longitude: 2.3522, recommendedMethod: 'MuslimWorldLeague', timeZone: 'Europe/Paris' },
  { label: 'Berlin', region: 'Germany', latitude: 52.52, longitude: 13.405, recommendedMethod: 'MuslimWorldLeague', timeZone: 'Europe/Berlin' },
  { label: 'Karachi', region: 'Pakistan', latitude: 24.8607, longitude: 67.0011, recommendedMethod: 'Karachi', timeZone: 'Asia/Karachi' },
  { label: 'Lahore', region: 'Pakistan', latitude: 31.5204, longitude: 74.3587, recommendedMethod: 'Karachi', timeZone: 'Asia/Karachi' },
  { label: 'Dhaka', region: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, recommendedMethod: 'Karachi', timeZone: 'Asia/Dhaka' },
  { label: 'Kuala Lumpur', region: 'Malaysia', latitude: 3.139, longitude: 101.6869, recommendedMethod: 'Singapore', timeZone: 'Asia/Kuala_Lumpur' },
  { label: 'Jakarta', region: 'Indonesia', latitude: -6.2088, longitude: 106.8456, recommendedMethod: 'Singapore', timeZone: 'Asia/Jakarta' },
  { label: 'Sydney', region: 'Australia', latitude: -33.8688, longitude: 151.2093, recommendedMethod: 'MuslimWorldLeague', timeZone: 'Australia/Sydney' }
];

function buildParameters(method: PrayerCalculationMethodKey, madhab: PrayerMadhabKey) {
  const params = CalculationMethod[method]();
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function calculateDailyPrayerTimes(
  settings: PrayerSettings,
  date: Date
): DailyPrayerSchedule {
  const coords = new Coordinates(settings.latitude, settings.longitude);
  const params = buildParameters(settings.method, settings.madhab);
  const times = new PrayerTimes(coords, date, params);

  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha
  };
}

export function getLivePrayerStatus(
  settings: PrayerSettings,
  now: Date = new Date()
): LivePrayerStatus {
  const schedule = calculateDailyPrayerTimes(settings, now);
  const nowMs = now.getTime();

  const ordered: Array<{ key: ObligatoryPrayerKey; time: Date }> = [
    { key: 'fajr', time: schedule.fajr },
    { key: 'dhuhr', time: schedule.dhuhr },
    { key: 'asr', time: schedule.asr },
    { key: 'maghrib', time: schedule.maghrib },
    { key: 'isha', time: schedule.isha }
  ];

  // Determine current active obligatory prayer window
  // Note: Between Sunrise and Dhuhr there is no active Fard prayer window.
  let currentPrayer: ObligatoryPrayerKey | null = null;
  if (nowMs >= schedule.fajr.getTime() && nowMs < schedule.sunrise.getTime()) {
    currentPrayer = 'fajr';
  } else if (nowMs >= schedule.dhuhr.getTime() && nowMs < schedule.asr.getTime()) {
    currentPrayer = 'dhuhr';
  } else if (nowMs >= schedule.asr.getTime() && nowMs < schedule.maghrib.getTime()) {
    currentPrayer = 'asr';
  } else if (nowMs >= schedule.maghrib.getTime() && nowMs < schedule.isha.getTime()) {
    currentPrayer = 'maghrib';
  } else if (nowMs >= schedule.isha.getTime()) {
    currentPrayer = 'isha';
  }

  const upcoming = ordered.find(item => item.time.getTime() > nowMs);
  if (upcoming) {
    return {
      schedule,
      currentPrayer,
      nextPrayer: upcoming.key,
      nextPrayerTime: upcoming.time,
      isTomorrowFajr: false
    };
  }

  // After Isha: next prayer is tomorrow's Fajr
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowSchedule = calculateDailyPrayerTimes(settings, tomorrow);

  return {
    schedule,
    currentPrayer,
    nextPrayer: 'fajr',
    nextPrayerTime: tomorrowSchedule.fajr,
    isTomorrowFajr: true
  };
}

export function formatPrayerTime(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      ...(timeZone ? { timeZone } : {})
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  }
}

export function formatTimeRemaining(target: Date, now: Date = new Date()): string {
  const diffMinutes = Math.max(0, Math.round((target.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours === 0) return `in ${mins}m`;
  if (mins === 0) return `in ${hours}h`;
  return `in ${hours}h ${mins}m`;
}

export function getMethodShortLabel(method: PrayerCalculationMethodKey): string {
  return CALCULATION_METHODS.find(m => m.key === method)?.shortLabel ?? method;
}
