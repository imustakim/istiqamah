import {
  DailySalahLog,
  ObligatoryPrayerKey,
  PausePeriod,
  PauseReason,
  PrayerStatus,
  RawatibKey,
  SalahLogs
} from '../types';

export interface PrayerMetadata {
  key: ObligatoryPrayerKey;
  label: string;
  arabic: string;
  fardRakats: string;
  fullRakats: string;
  timeHint: string;
}

export interface RawatibSlot {
  key: RawatibKey;
  label: string;
  shortLabel: string;
  rakats: number;
}

export const OBLIGATORY_PRAYER_KEYS: readonly ObligatoryPrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha'
];

export const OBLIGATORY_PRAYERS: readonly PrayerMetadata[] = [
  {
    key: 'fajr',
    label: 'Fajr',
    arabic: 'الفجر',
    fardRakats: '2 Fard',
    fullRakats: '2 Sunnah + 2 Fard',
    timeHint: 'Dawn before Sunrise'
  },
  {
    key: 'dhuhr',
    label: 'Dhuhr',
    arabic: 'الظهر',
    fardRakats: '4 Fard',
    fullRakats: '4 Sunnah + 4 Fard + 2 Sunnah',
    timeHint: 'Midday after Zenith'
  },
  {
    key: 'asr',
    label: 'Asr',
    arabic: 'العصر',
    fardRakats: '4 Fard',
    fullRakats: '4 Fard',
    timeHint: 'Late Afternoon'
  },
  {
    key: 'maghrib',
    label: 'Maghrib',
    arabic: 'المغرب',
    fardRakats: '3 Fard',
    fullRakats: '3 Fard + 2 Sunnah',
    timeHint: 'Just after Sunset'
  },
  {
    key: 'isha',
    label: 'Isha',
    arabic: 'العشاء',
    fardRakats: '4 Fard',
    fullRakats: '4 Fard + 2 Sunnah + Witr',
    timeHint: 'Nightfall'
  }
];

export const RAWATIB_SLOTS: readonly RawatibSlot[] = [
  { key: 'fajrBefore', label: '2 before Fajr', shortLabel: 'Fajr (2)', rakats: 2 },
  { key: 'dhuhrBefore', label: '4 before Dhuhr', shortLabel: 'Pre-Dhuhr (4)', rakats: 4 },
  { key: 'dhuhrAfter', label: '2 after Dhuhr', shortLabel: 'Post-Dhuhr (2)', rakats: 2 },
  { key: 'maghribAfter', label: '2 after Maghrib', shortLabel: 'Maghrib (2)', rakats: 2 },
  { key: 'ishaAfter', label: '2 after Isha', shortLabel: 'Isha (2)', rakats: 2 }
];

export const PAUSE_REASON_LABELS: Record<PauseReason, string> = {
  exemption: 'Exemption / Menstruation',
  travel: 'Travel (Safar)',
  illness: 'Illness / Recovery',
  other: 'Personal Pause'
};

export function isPrayerCompleted(status: PrayerStatus | undefined): boolean {
  return (
    status === 'completed' ||
    status === 'jamaah' ||
    status === 'late' ||
    status === 'excused'
  );
}

export function hasLoggedObligatoryPrayer(log?: DailySalahLog): boolean {
  return Boolean(
    log &&
      OBLIGATORY_PRAYER_KEYS.some(key => Boolean(log[key]) && log[key] !== 'unlogged')
  );
}

export function createEmptySalahLog(): DailySalahLog {
  return {
    fajr: 'unlogged',
    dhuhr: 'unlogged',
    asr: 'unlogged',
    maghrib: 'unlogged',
    isha: 'unlogged',
    tahajjud: false,
    duha: false,
    rawatib: {},
    notes: ''
  };
}

export function createExcusedSalahLog(existing?: DailySalahLog): DailySalahLog {
  return {
    ...(existing || createEmptySalahLog()),
    fajr: 'excused',
    dhuhr: 'excused',
    asr: 'excused',
    maghrib: 'excused',
    isha: 'excused'
  };
}

export function countCompletedPrayers(log?: DailySalahLog): number {
  if (!log) return 0;
  return OBLIGATORY_PRAYER_KEYS.filter(key => isPrayerCompleted(log[key])).length;
}

export function countRawatibRakats(log?: DailySalahLog): number {
  if (!log?.rawatib) return 0;
  return RAWATIB_SLOTS.reduce(
    (sum, slot) => sum + (log.rawatib?.[slot.key] ? slot.rakats : 0),
    0
  );
}

export function getPauseForDate(
  pausePeriods: readonly PausePeriod[] | undefined,
  dateKey: string,
  maxOpenDateKey?: string
): PausePeriod | undefined {
  if (!pausePeriods || pausePeriods.length === 0) return undefined;
  return pausePeriods.find(
    period =>
      dateKey >= period.startDate &&
      (period.endDate
        ? dateKey <= period.endDate
        : !maxOpenDateKey || dateKey <= maxOpenDateKey)
  );
}

export function getActivePause(
  pausePeriods: readonly PausePeriod[] | undefined
): PausePeriod | undefined {
  if (!pausePeriods || pausePeriods.length === 0) return undefined;
  return pausePeriods.find(period => !period.endDate);
}

export interface PrayerDiagnosticRow {
  key: ObligatoryPrayerKey;
  label: string;
  arabic: string;
  logged: number;
  jamaah: number;
  onTime: number;
  late: number;
  excused: number;
  missed: number;
  completionRate: number;
  jamaahRate: number;
}

export function getPerPrayerBreakdown(
  salahLogs: SalahLogs,
  year: number,
  monthIndex: number,
  referenceDate: Date = new Date()
): PrayerDiagnosticRow[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);

  const isCurrentMonth = ref.getFullYear() === year && ref.getMonth() === monthIndex;
  const isFutureMonth =
    year > ref.getFullYear() || (year === ref.getFullYear() && monthIndex > ref.getMonth());
  const cutoff = isFutureMonth ? 0 : isCurrentMonth ? ref.getDate() : daysInMonth;

  return OBLIGATORY_PRAYERS.map(prayer => {
    let logged = 0;
    let jamaah = 0;
    let onTime = 0;
    let late = 0;
    let excused = 0;
    let missed = 0;

    for (let d = 1; d <= cutoff; d++) {
      const m = String(monthIndex + 1).padStart(2, '0');
      const day = String(d).padStart(2, '0');
      const key = `${year}-${m}-${day}`;
      const status = salahLogs[key]?.[prayer.key];
      if (!status || status === 'unlogged') continue;

      logged++;
      if (status === 'jamaah') jamaah++;
      else if (status === 'completed') onTime++;
      else if (status === 'late') late++;
      else if (status === 'excused') excused++;
      else if (status === 'missed') missed++;
    }

    const completed = jamaah + onTime + late + excused;
    const prayed = jamaah + onTime + late;
    const completionRate = logged > 0 ? Math.round((completed / logged) * 100) : 0;
    const jamaahRate = prayed > 0 ? Math.round((jamaah / prayed) * 100) : 0;

    return {
      key: prayer.key,
      label: prayer.label,
      arabic: prayer.arabic,
      logged,
      jamaah,
      onTime,
      late,
      excused,
      missed,
      completionRate,
      jamaahRate
    };
  });
}
