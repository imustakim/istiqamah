// Zero-dependency Hijri calendar formatting & Sunnah fasting day detection via Intl API

const HIJRI_LOCALES = [
  'en-US-u-ca-islamic-umalqura-nu-latn',
  'en-US-u-ca-islamic-nu-latn',
  'en-u-ca-islamic-umalqura',
  'en-u-ca-islamic'
] as const;

export interface HijriDateParts {
  day: number;
  month: number;
  monthName: string;
  year: number;
}

interface HijriFormatterPair {
  longFormatter: Intl.DateTimeFormat;
  numericFormatter: Intl.DateTimeFormat;
}

let cachedFormatters: HijriFormatterPair | null | undefined;

function extractHijriParts(
  date: Date,
  { longFormatter, numericFormatter }: HijriFormatterPair
): HijriDateParts | null {
  const longParts = longFormatter.formatToParts(date);
  const numericParts = numericFormatter.formatToParts(date);

  const dayStr = longParts.find(p => p.type === 'day')?.value;
  const monthName = longParts.find(p => p.type === 'month')?.value;
  const yearStr = longParts.find(p => p.type === 'year')?.value;
  const monthStr = numericParts.find(p => p.type === 'month')?.value;

  const day = dayStr ? Number.parseInt(dayStr, 10) : Number.NaN;
  const month = monthStr ? Number.parseInt(monthStr, 10) : Number.NaN;
  const year = yearStr ? Number.parseInt(yearStr, 10) : Number.NaN;

  if (
    monthName &&
    !monthName.includes('Invalid') &&
    Number.isInteger(day) &&
    day >= 1 &&
    day <= 30 &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(year) &&
    year >= 1300 &&
    year <= 1600
  ) {
    return { day, month, monthName, year };
  }
  return null;
}

/**
 * Extracts numeric Hijri parts using formatToParts() and omits the browser's `era` token,
 * preventing the ICU/WebKit bug that renders "BC" instead of "AH" on iOS Safari and Android.
 */
export function getHijriParts(date: Date): HijriDateParts | null {
  if (cachedFormatters) {
    try {
      return extractHijriParts(date, cachedFormatters);
    } catch {
      return null;
    }
  }
  if (cachedFormatters === null) return null;

  for (const locale of HIJRI_LOCALES) {
    try {
      const pair: HijriFormatterPair = {
        longFormatter: new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }),
        numericFormatter: new Intl.DateTimeFormat(locale, {
          month: 'numeric'
        })
      };
      const parsed = extractHijriParts(date, pair);
      if (parsed) {
        cachedFormatters = pair;
        return parsed;
      }
    } catch {
      // Try next fallback locale
    }
  }
  cachedFormatters = null;
  return null;
}

export function formatHijriDate(date: Date): string | null {
  const parts = getHijriParts(date);
  if (!parts) return null;
  return `${parts.day} ${parts.monthName} ${parts.year} AH`;
}

export function formatHijriMonthRange(year: number, monthIndex: number): string | null {
  const startParts = getHijriParts(new Date(year, monthIndex, 1));
  const endParts = getHijriParts(new Date(year, monthIndex + 1, 0));
  if (!startParts || !endParts) return null;

  if (startParts.month === endParts.month && startParts.year === endParts.year) {
    return `${startParts.monthName} ${startParts.year} AH`;
  }
  if (startParts.year === endParts.year) {
    return `${startParts.monthName} – ${endParts.monthName} ${endParts.year} AH`;
  }
  return `${startParts.monthName} ${startParts.year} – ${endParts.monthName} ${endParts.year} AH`;
}

export function getHijriDayOfMonth(date: Date): number | null {
  return getHijriParts(date)?.day ?? null;
}

export interface SunnahFastingCue {
  isSunnahDay: boolean;
  isMondayOrThursday: boolean;
  isAyyamAlBid: boolean;
  isProhibitedDay: boolean;
  prohibitedReason?: 'eid-al-fitr' | 'eid-al-adha' | 'ayyam-al-tashriq';
  isRamadan: boolean;
  hijriDay: number | null;
  labels: string[];
}

export function getSunnahFastingCue(date: Date): SunnahFastingCue {
  const dayOfWeek = date.getDay();
  const isMonday = dayOfWeek === 1;
  const isThursday = dayOfWeek === 4;
  const isMondayOrThursday = isMonday || isThursday;

  const parts = getHijriParts(date);
  const hijriDay = parts?.day ?? null;
  const hijriMonth = parts?.month ?? null;

  // Fasting is prohibited on Eid al-Fitr (1 Shawwal) and Eid al-Adha + Ayyam al-Tashriq (10–13 Dhul-Hijjah)
  const prohibitedReason: SunnahFastingCue['prohibitedReason'] =
    hijriMonth === 10 && hijriDay === 1
      ? 'eid-al-fitr'
      : hijriMonth === 12 && hijriDay === 10
      ? 'eid-al-adha'
      : hijriMonth === 12 && hijriDay !== null && hijriDay >= 11 && hijriDay <= 13
      ? 'ayyam-al-tashriq'
      : undefined;
  const isProhibitedDay = Boolean(prohibitedReason);

  // Ramadan (month 9) fasts are obligatory (Fard), not voluntary Sunnah recommendations
  const isRamadan = hijriMonth === 9;

  if (isProhibitedDay || isRamadan) {
    return {
      isSunnahDay: false,
      isMondayOrThursday: false,
      isAyyamAlBid: false,
      isProhibitedDay,
      prohibitedReason,
      isRamadan,
      hijriDay,
      labels: []
    };
  }

  const isAyyamAlBid = hijriDay !== null && hijriDay >= 13 && hijriDay <= 15;

  const labels: string[] = [];
  if (isMonday) labels.push('Monday Sunnah');
  if (isThursday) labels.push('Thursday Sunnah');
  if (isAyyamAlBid && hijriDay !== null) {
    labels.push(`Ayyam al-Bid (${hijriDay}th)`);
  }

  return {
    isSunnahDay: labels.length > 0,
    isMondayOrThursday,
    isAyyamAlBid,
    isProhibitedDay: false,
    isRamadan: false,
    hijriDay,
    labels
  };
}
