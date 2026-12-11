import { describe, expect, it } from 'vitest';
import { AppState } from '../types';
import { INITIAL_HABITS, INITIAL_QAZA_BANK } from '../utils/storage';
import { trackerReducer } from './trackerReducer';

const createState = (): AppState => ({
  habits: INITIAL_HABITS.slice(0, 3).map(h => ({ ...h })),
  habitLogs: {
    'salah-daily': {},
    'quran-recitation': { '2026-12-11': 'skipped' },
    'morning-evening-adhkar': {}
  },
  salahLogs: {
    '2026-12-11': {
      fajr: 'jamaah',
      dhuhr: 'unlogged',
      asr: 'late',
      maghrib: 'missed',
      isha: 'unlogged'
    }
  },
  qazaBank: { ...INITIAL_QAZA_BANK },
  selectedMonth: 11,
  selectedYear: 2026,
  activeView: 'matrix',
  filterCategory: 'all',
  soundEnabled: true,
  theme: 'dark'
});

describe('trackerReducer', () => {
  it('cycles habit status done -> skipped -> none -> done', () => {
    let state = createState();
    state = trackerReducer(state, {
      type: 'TOGGLE_HABIT_DAY',
      habitId: 'morning-evening-adhkar',
      dateKey: '2026-12-11'
    });
    expect(state.habitLogs['morning-evening-adhkar']['2026-12-11']).toBe('done');

    state = trackerReducer(state, {
      type: 'TOGGLE_HABIT_DAY',
      habitId: 'morning-evening-adhkar',
      dateKey: '2026-12-11'
    });
    expect(state.habitLogs['morning-evening-adhkar']['2026-12-11']).toBe('skipped');

    state = trackerReducer(state, {
      type: 'TOGGLE_HABIT_DAY',
      habitId: 'morning-evening-adhkar',
      dateKey: '2026-12-11'
    });
    expect(state.habitLogs['morning-evening-adhkar']['2026-12-11']).toBe('none');
  });

  it('marks skipped habits done and preserves jamaah/late prayers on MARK_ALL_DONE_FOR_DATE', () => {
    const state = createState();
    const next = trackerReducer(state, {
      type: 'MARK_ALL_DONE_FOR_DATE',
      dateKey: '2026-12-11',
      habitIds: state.habits.map(h => h.id)
    });

    expect(next.habitLogs['quran-recitation']['2026-12-11']).toBe('done');
    expect(next.habitLogs['morning-evening-adhkar']['2026-12-11']).toBe('done');
    expect(next.salahLogs['2026-12-11'].fajr).toBe('jamaah');
    expect(next.salahLogs['2026-12-11'].asr).toBe('late');
    expect(next.salahLogs['2026-12-11'].dhuhr).toBe('completed');
    expect(next.salahLogs['2026-12-11'].maghrib).toBe('completed');
    expect(next.salahLogs['2026-12-11'].isha).toBe('completed');
  });

  it('protects Daily Salah from deletion and archiving, while archiving preserves logs for regular habits', () => {
    let state = createState();

    state = trackerReducer(state, { type: 'DELETE_HABIT', habitId: 'salah-daily' });
    expect(state.habits.some(h => h.id === 'salah-daily')).toBe(true);

    state = trackerReducer(state, { type: 'ARCHIVE_HABIT', habitId: 'salah-daily', archived: true });
    expect(state.habits.find(h => h.id === 'salah-daily')?.archived).toBeFalsy();

    state = trackerReducer(state, {
      type: 'ARCHIVE_HABIT',
      habitId: 'quran-recitation',
      archived: true
    });
    expect(state.habits.find(h => h.id === 'quran-recitation')?.archived).toBe(true);
    expect(state.habitLogs['quran-recitation']['2026-12-11']).toBe('skipped');
  });

  it('reorders habits cleanly up and down within visible order', () => {
    const state = createState();
    const moved = trackerReducer(state, {
      type: 'REORDER_HABIT',
      habitId: 'morning-evening-adhkar',
      direction: 'up'
    });
    expect(moved.habits.map(h => h.id)).toEqual([
      'salah-daily',
      'morning-evening-adhkar',
      'quran-recitation'
    ]);
  });

  it('saves and clears Muhasabah reflections and manages Pause Mode periods', () => {
    let state = createState();
    state = trackerReducer(state, {
      type: 'SAVE_REFLECTION',
      dateKey: '2026-12-11',
      reflection: { note: 'Grateful for quiet morning', state: 'peaceful', updatedAt: '2026-12-11T20:00:00Z' }
    });
    expect(state.reflections?.['2026-12-11']?.state).toBe('peaceful');

    state = trackerReducer(state, {
      type: 'SAVE_REFLECTION',
      dateKey: '2026-12-11',
      reflection: null
    });
    expect(state.reflections?.['2026-12-11']).toBeUndefined();

    state = trackerReducer(state, {
      type: 'START_PAUSE',
      id: 'p1',
      startDate: '2026-12-11',
      reason: 'travel',
      protectSpiritualHabits: true
    });
    expect(state.pausePeriods?.[0]?.id).toBe('p1');
    expect(state.pausePeriods?.[0]?.endDate).toBeUndefined();

    state = trackerReducer(state, {
      type: 'END_PAUSE',
      pauseId: 'p1',
      endDate: '2026-12-13'
    });
    expect(state.pausePeriods?.[0]?.endDate).toBe('2026-12-13');
  });

  it('logs and clears fasting days and clamps Qaza fasts at zero', () => {
    let state = createState();
    state = trackerReducer(state, {
      type: 'SET_FASTING_LOG',
      dateKey: '2026-12-10',
      fastingType: 'sunnah'
    });
    expect(state.fastingLogs?.['2026-12-10']).toBe('sunnah');

    state = trackerReducer(state, {
      type: 'SET_FASTING_LOG',
      dateKey: '2026-12-10',
      fastingType: null
    });
    expect(state.fastingLogs?.['2026-12-10']).toBeUndefined();

    state = trackerReducer(state, { type: 'ADJUST_QAZA_FASTS', delta: 3 });
    expect(state.qazaFastsDue).toBe(3);
    state = trackerReducer(state, { type: 'ADJUST_QAZA_FASTS', delta: -5 });
    expect(state.qazaFastsDue).toBe(0);
  });

  it('records lastExportedAt on RECORD_EXPORT', () => {
    const state = createState();
    const next = trackerReducer(state, {
      type: 'RECORD_EXPORT',
      exportedAt: '2026-12-15T09:30:00.000Z'
    });
    expect(next.lastExportedAt).toBe('2026-12-15T09:30:00.000Z');
  });

  it('completes onboarding and adds starter habits without duplicating existing IDs', () => {
    let state = createState();
    state = trackerReducer(state, { type: 'COMPLETE_ONBOARDING' });
    expect(state.onboardingCompleted).toBe(true);

    const next = trackerReducer(state, {
      type: 'ADD_HABITS_BATCH',
      habits: [
        {
          id: 'quran-recitation', // already in createState()
          name: 'Duplicate',
          category: 'Spiritual',
          color: '#2F5A4B',
          icon: 'BookOpen',
          frequency: 'daily',
          createdAt: '2026-12-11'
        },
        {
          id: 'daily-walk',
          name: 'Daily Walk',
          category: 'Fitness',
          color: '#7C5D4F',
          icon: 'Footprints',
          frequency: 'daily',
          createdAt: '2026-12-11'
        }
      ]
    });

    expect(next.habits.filter(h => h.id === 'quran-recitation')).toHaveLength(1);
    expect(next.habits.some(h => h.id === 'daily-walk')).toBe(true);
    expect(next.habitLogs['daily-walk']).toEqual({});
  });

  it('sets onboardingCompleted=true and resets filterCategory on RESTORE_BACKUP', () => {
    const state: AppState = {
      ...createState(),
      onboardingCompleted: false,
      filterCategory: 'Health'
    };
    const next = trackerReducer(state, {
      type: 'RESTORE_BACKUP',
      payload: {
        habits: state.habits.slice(0, 1),
        habitLogs: {},
        salahLogs: {},
        qazaBank: { ...INITIAL_QAZA_BANK }
      }
    });

    expect(next.onboardingCompleted).toBe(true);
    expect(next.filterCategory).toBe('all');
  });

  it('clamps closed pause endDate >= startDate when starting a backdated pause', () => {
    let state = createState();
    state = trackerReducer(state, {
      type: 'START_PAUSE',
      id: 'p-later',
      startDate: '2026-12-10',
      reason: 'travel',
      protectSpiritualHabits: false
    });

    state = trackerReducer(state, {
      type: 'START_PAUSE',
      id: 'p-earlier',
      startDate: '2026-12-05',
      reason: 'illness',
      protectSpiritualHabits: true
    });

    const closed = state.pausePeriods?.find(p => p.id === 'p-later');
    expect(closed?.endDate).toBe('2026-12-10');
  });
});
