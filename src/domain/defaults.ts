import type { AppData, Settings } from './types.ts';

export const DEFAULT_SETTINGS: Settings = {
  gymPlan: ['upper', 'lower', 'rest', 'upper', 'lower', 'rest', 'rest'],
  busyPlan: ['upper', 'rest', 'rest', 'lower', 'rest', 'rest', 'rest'],
  busyWeeks: [],
  gymStart: '18:00',
  gymMinutes: 75,
  travel: {
    homeToUni: 0,
    homeToWork: 0,
    homeToGym: 0,
    uniToWork: null,
    uniToGym: null,
    workToGym: null,
  },
  theme: 'auto',
  lastBackupAt: null,
  setupDone: false,
};

export function emptyData(): AppData {
  return {
    lectures: [],
    shifts: [],
    presets: [],
    tasks: [],
    gymDays: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
