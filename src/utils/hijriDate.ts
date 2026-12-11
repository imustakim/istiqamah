// Zero-dependency Hijri calendar formatting & Sunnah fasting day detection via Intl API

const HIJRI_LOCALES = ['en-u-ca-islamic-umalqura', 'en-u-ca-islamic'] as const;

export function formatHijriDate(date: Date): string | null {
  for (const locale of HIJRI_LOCALES) {
    try {
      const formatted = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date);
      if (formatted && !formatted.includes('Invalid')) {
        return formatted;
      }
    } catch {
      // Try next fallback locale
    }
  }
  return null;
}

export function formatHijriMonthRange(year: number, monthIndex: number): string | null {
  const start = new Date(year, monthIndex, 1);
  const end = new Date(year, monthIndex + 1, 0);

  for (const locale of HIJRI_LOCALES) {
    try {
      const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long' });
      const yearFmt = new Intl.DateTimeFormat(locale, { year: 'numeric' });
      const startMonth = monthFmt.format(start);
      const endMonth = monthFmt.format(end);
      const endYear = yearFmt.format(end);

      if (!startMonth || !endYear) continue;
      if (startMonth === endMonth) {
        return `${startMonth} ${endYear}`;
      }
      return `${startMonth} – ${endMonth} ${endYear}`;
    } catch {
      // Try next fallback locale
    }
  }
  return null;
}

export function getHijriDayOfMonth(date: Date): number | null {
  for (const locale of HIJRI_LOCALES) {
    try {
      const parts = new Intl.DateTimeFormat(`${locale}-nu-latn`, {
        day: 'numeric'
      }).formatToParts(date);
      const dayPart = parts.find(p => p.type === 'day')?.value;
      const parsed = dayPart ? Number.parseInt(dayPart, 10) : Number.NaN;
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 30) {
        return parsed;
      }
    } catch {
      // Try next fallback locale
    }
  }
  return null;
}

export interface SunnahFastingCue {
  isSunnahDay: boolean;
  isMondayOrThursday: boolean;
  isAyyamAlBaid: boolean;
  hijriDay: number | null;
  labels: string[];
}

export function getSunnahFastingCue(date: Date): SunnahFastingCue {
  const dayOfWeek = date.getDay();
  const isMonday = dayOfWeek === 1;
  const isThursday = dayOfWeek === 4;
  const isMondayOrThursday = isMonday || isThursday;

  const hijriDay = getHijriDayOfMonth(date);
  const isAyyamAlBaid = hijriDay !== null && hijriDay >= 13 && hijriDay <= 15;

  const labels: string[] = [];
  if (isMonday) labels.push('Monday Sunnah');
  if (isThursday) labels.push('Thursday Sunnah');
  if (isAyyamAlBaid && hijriDay !== null) {
    labels.push(`Ayyam al-Baid (${hijriDay}th)`);
  }

  return {
    isSunnahDay: labels.length > 0,
    isMondayOrThursday,
    isAyyamAlBaid,
    hijriDay,
    labels
  };
}
