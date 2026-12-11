import { describe, expect, it } from 'vitest';
import { AppState } from '../types';
import {
  DEFAULT_SALAH_HABIT,
  INITIAL_HABITS,
  INITIAL_QAZA_BANK,
  createFreshAppState,
  createSampleAppState,
  exportDataAsCSV,
  loadAppState,
  needsBackupReminder,
  validateBackupPayload
} from './storage';

describe('validateBackupPayload', () => {
  it('accepts valid backup data including optional archived, targetPerMonth, and witr history', () => {
    const payload = {
      habits: [
        ...INITIAL_HABITS,
        {
          id: 'custom-1',
          name: 'Weekly Charity',
          category: 'Spiritual' as const,
          color: '#1F5E4B',
          icon: 'Heart',
          frequency: 'flexible' as const,
          targetPerMonth: 4,
          archived: true,
          createdAt: '2026-12-01'
        }
      ],
      habitLogs: {
        [DEFAULT_SALAH_HABIT.id]: { '2026-12-10': 'done' as const }
      },
      salahLogs: {
        '2026-12-10': {
          fajr: 'jamaah' as const,
          dhuhr: 'completed' as const,
          asr: 'completed' as const,
          maghrib: 'completed' as const,
          isha: 'completed' as const,
          rawatib: { fajrBefore: true, dhuhrBefore: false }
        }
      },
      qazaBank: {
        ...INITIAL_QAZA_BANK,
        history: [{ date: '2026-12-10', prayer: 'witr' as const, type: 'repaid' as const, count: 2 }]
      },
      reflections: {
        '2026-12-10': {
          note: 'Alhamdulillah for a calm Fajr',
          state: 'grateful' as const,
          updatedAt: '2026-12-10T21:00:00.000Z'
        }
      },
      pausePeriods: [
        {
          id: 'pause-1',
          startDate: '2026-12-01',
          endDate: '2026-12-04',
          reason: 'exemption' as const,
          protectSpiritualHabits: true
        }
      ],
      prayerSettings: {
        latitude: 43.6532,
        longitude: -79.3832,
        locationLabel: 'Toronto',
        method: 'NorthAmerica' as const,
        madhab: 'shafi' as const
      },
      fastingLogs: {
        '2026-12-10': 'sunnah' as const
      },
      qazaFastsDue: 4
    };

    expect(validateBackupPayload(payload)).toBe(true);
  });

  it('rejects malformed payloads safely', () => {
    expect(validateBackupPayload(null)).toBe(false);
    expect(validateBackupPayload({ habits: 'bad', habitLogs: {}, salahLogs: {}, qazaBank: {} })).toBe(false);
    expect(
      validateBackupPayload({
        habits: [],
        habitLogs: { h1: { '2026-12-01': 'invalid-status' } },
        salahLogs: {},
        qazaBank: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
      })
    ).toBe(false);
    expect(
      validateBackupPayload({
        habits: [],
        habitLogs: {},
        salahLogs: {},
        qazaBank: { fajr: -2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
      })
    ).toBe(false);
    expect(
      validateBackupPayload(
        JSON.parse(
          '{"habits":[],"habitLogs":{"__proto__":{}},"salahLogs":{},"qazaBank":{"fajr":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}}'
        )
      )
    ).toBe(false);
    expect(
      validateBackupPayload({
        habits: [],
        habitLogs: {},
        salahLogs: {
          '2026-12-01': {
            fajr: 'completed',
            dhuhr: 'completed',
            asr: 'completed',
            maghrib: 'completed',
            isha: 'completed',
            notes: 123
          }
        },
        qazaBank: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
      })
    ).toBe(false);
    expect(
      validateBackupPayload({
        habits: [],
        habitLogs: {},
        salahLogs: {
          '2026-12-01': {
            fajr: 'completed',
            dhuhr: 'completed',
            asr: 'completed',
            maghrib: 'completed',
            isha: 'completed',
            rawatib: { unknownSlot: true }
          }
        },
        qazaBank: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
      })
    ).toBe(false);
    expect(
      validateBackupPayload(
        JSON.parse(
          '{"habits":[],"habitLogs":{},"salahLogs":{"2026-12-01":{"fajr":"completed","dhuhr":"completed","asr":"completed","maghrib":"completed","isha":"completed","rawatib":{"__proto__":true}}},"qazaBank":{"fajr":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}}'
        )
      )
    ).toBe(false);
  });
});

describe('exportDataAsCSV', () => {
  it('exports sorted chronological rows with RFC-4180 escaping for notes and habit names', () => {
    const state: AppState = {
      habits: [
        {
          id: 'h1',
          name: 'Quran, Pages',
          category: 'Spiritual',
          color: '#135E5C',
          icon: 'BookOpen',
          frequency: 'daily',
          createdAt: '2026-11-01'
        },
        {
          id: 'h2',
          name: 'Walk "Outside"',
          category: 'Fitness',
          color: '#6D6A5E',
          icon: 'Footprints',
          frequency: 'daily',
          archived: true,
          createdAt: '2026-11-01'
        }
      ],
      habitLogs: {
        h1: { '2026-12-02': 'done', '2026-12-01': 'skipped' },
        h2: { '2026-12-02': 'none' }
      },
      salahLogs: {
        '2026-12-02': {
          fajr: 'jamaah',
          dhuhr: 'completed',
          asr: 'late',
          maghrib: 'completed',
          isha: 'missed',
          tahajjud: true,
          duha: false,
          rawatib: { fajrBefore: true, dhuhrBefore: true }
        }
      },
      qazaBank: { ...INITIAL_QAZA_BANK },
      reflections: {
        '2026-12-01': {
          note: 'Focused, "calm"\nnext line',
          state: 'peaceful',
          updatedAt: '2026-12-01T21:00:00Z'
        }
      },
      fastingLogs: {
        '2026-12-02': 'sunnah'
      },
      selectedMonth: 11,
      selectedYear: 2026,
      activeView: 'today',
      filterCategory: 'all',
      soundEnabled: true,
      theme: 'dark'
    };

    const csv = exportDataAsCSV(state);
    const lines = csv.split('\n');
    expect(lines[0]).toBe(
      'Date,Fajr,Dhuhr,Asr,Maghrib,Isha,Tahajjud,Duha,Rawatib,Fasting,Reflection State,Reflection Note,"Quran, Pages","Walk ""Outside"" (Archived)"'
    );
    // Chronological: 2026-12-01 comes first, with escaped multi-line quoted note
    expect(csv).toContain(
      '2026-12-01,unlogged,unlogged,unlogged,unlogged,unlogged,no,no,0/12,,peaceful,"Focused, ""calm""\nnext line",skipped,none'
    );
    expect(csv).toContain(
      '2026-12-02,jamaah,completed,late,completed,missed,yes,no,6/12,sunnah,,,done,none'
    );
  });

  it('neutralizes spreadsheet formula prefixes in exported notes and habit names', () => {
    const state: AppState = {
      habits: [
        {
          id: 'h1',
          name: '+DangerousHabit',
          category: 'Spiritual',
          color: '#135E5C',
          icon: 'BookOpen',
          frequency: 'daily',
          createdAt: '2026-12-01'
        }
      ],
      habitLogs: { h1: { '2026-12-01': 'done' } },
      salahLogs: {},
      qazaBank: { ...INITIAL_QAZA_BANK },
      reflections: {
        '2026-12-01': {
          note: '=SUM(A1:A2)',
          updatedAt: '2026-12-01T21:00:00Z'
        }
      },
      selectedMonth: 11,
      selectedYear: 2026,
      activeView: 'today',
      filterCategory: 'all',
      soundEnabled: true,
      theme: 'dark'
    };

    const csv = exportDataAsCSV(state);
    expect(csv.split('\n')[0]).toContain("'+DangerousHabit");
    expect(csv).toContain("'=SUM(A1:A2)");
  });
});

describe('needsBackupReminder', () => {
  const now = new Date(2026, 11, 15, 12, 0, 0);

  it('checks lastExportedAt against the 30-day threshold when present', () => {
    const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyOneDaysAgo = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString();

    expect(
      needsBackupReminder({ lastExportedAt: fiveDaysAgo, habitLogs: {}, salahLogs: {} }, now)
    ).toBe(false);
    expect(
      needsBackupReminder({ lastExportedAt: thirtyOneDaysAgo, habitLogs: {}, salahLogs: {} }, now)
    ).toBe(true);
  });

  it('falls back to earliest logged date when never exported', () => {
    expect(
      needsBackupReminder(
        {
          lastExportedAt: undefined,
          habitLogs: { h1: { '2026-12-05': 'done' } },
          salahLogs: {}
        },
        now
      )
    ).toBe(false);

    expect(
      needsBackupReminder(
        {
          lastExportedAt: undefined,
          habitLogs: {},
          salahLogs: {
            '2026-11-10': {
              fajr: 'completed',
              dhuhr: 'completed',
              asr: 'completed',
              maghrib: 'completed',
              isha: 'completed'
            }
          }
        },
        now
      )
    ).toBe(true);
  });

  it('suppresses backup reminder while onboarding is incomplete in sample mode', () => {
    expect(
      needsBackupReminder(
        {
          lastExportedAt: undefined,
          onboardingCompleted: false,
          habitLogs: { h1: { '2026-10-01': 'done' } },
          salahLogs: {}
        },
        now
      )
    ).toBe(false);
  });
});

describe('createSampleAppState, createFreshAppState & loadAppState', () => {
  it('creates a populated sample-data first-time state anchored to the provided date', () => {
    const sample = createSampleAppState(new Date(2026, 5, 15));
    expect(sample.habits.length).toBe(INITIAL_HABITS.length);
    expect(Object.keys(sample.salahLogs).some(k => k.startsWith('2026-06-'))).toBe(true);
    expect(Object.keys(sample.habitLogs['salah-daily'] || {}).length).toBeGreaterThan(0);
    expect(sample.qazaBank.fajr).toBe(INITIAL_QAZA_BANK.fajr);
    expect(sample.onboardingCompleted).toBe(false);
  });

  it('returns populated sample data on brand-new empty localStorage', () => {
    const originalStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => null,
        setItem: () => undefined
      }
    });

    try {
      const loaded = loadAppState();
      expect(loaded.habits.length).toBe(INITIAL_HABITS.length);
      expect(Object.keys(loaded.salahLogs).length).toBeGreaterThan(0);
      expect(loaded.onboardingCompleted).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage
      });
    }
  });

  it('creates a clean first-time state with only Daily Salah and onboarding pending', () => {
    const fresh = createFreshAppState(new Date(2026, 11, 11));
    expect(fresh.habits).toHaveLength(1);
    expect(fresh.habits[0].isSalah).toBe(true);
    expect(fresh.habitLogs['salah-daily']).toEqual({});
    expect(fresh.salahLogs).toEqual({});
    expect(fresh.qazaBank).toEqual({
      fajr: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
      witr: 0,
      history: []
    });
    expect(fresh.onboardingCompleted).toBe(false);
  });

  it('marks pre-existing saved localStorage data as onboardingCompleted=true for returning users', () => {
    const legacySaved = {
      habits: [DEFAULT_SALAH_HABIT],
      habitLogs: { [DEFAULT_SALAH_HABIT.id]: { '2026-12-10': 'done' } },
      salahLogs: {},
      qazaBank: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
    };
    const originalStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) =>
          key === 'monthly_habit_tracker_v1' ? JSON.stringify(legacySaved) : null,
        setItem: () => undefined
      }
    });

    try {
      const loaded = loadAppState();
      expect(loaded.onboardingCompleted).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage
      });
    }
  });
});
