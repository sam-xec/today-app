import type { AppData, Preset, Settings } from './types.ts';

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
  remindBackupAt: null,
  setupDone: false,
  usingSample: false,
};

/** A starting point. They can be edited or deleted on the Shifts screen. */
export const DEFAULT_PRESETS: Preset[] = [
  { id: 'preset-open', name: 'Open', start: '07:00', end: '15:00' },
  { id: 'preset-mid', name: 'Mid', start: '11:00', end: '19:00' },
  { id: 'preset-close', name: 'Close', start: '17:00', end: '01:00' },
];

export function emptyData(): AppData {
  return {
    lectures: [],
    shifts: [],
    presets: structuredClone(DEFAULT_PRESETS),
    tasks: [],
    gymDays: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
