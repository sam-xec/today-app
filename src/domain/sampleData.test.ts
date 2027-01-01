import { expect, it } from 'vitest';
import { makeBackup, readBackup } from './backup.ts';
import { eventsOn } from './events.ts';
import { clearSample, freshData, isUntouched, sampleData } from './sampleData.ts';
import { weekDates } from './time.ts';

it('sample data is valid and has something on every day of the week', () => {
  for (const today of weekDates('2027-02-01')) {
    const data = sampleData(today, 'auto', 0);
    expect(eventsOn(data, today).length).toBeGreaterThan(0);
    expect(readBackup(makeBackup(data, 0))).toMatchObject({ ok: true, data });
  }
});

it('clearing sample data keeps what the user added', () => {
  const sample = sampleData('2027-02-01', 'dark', 5);
  expect(clearSample(sample, 5)).toEqual(freshData('dark', 5));

  const mine = { ...sample.tasks[0]!, id: 'mine', title: 'My real task' };
  const cleared = clearSample({ ...sample, tasks: [...sample.tasks, mine] }, 5);
  expect(cleared.tasks).toEqual([mine]);
  expect(cleared.settings).toMatchObject({ usingSample: false, setupDone: true });
});

it('knows when something has been entered, so sample data is not offered over it', () => {
  const fresh = freshData('dark', 5);
  expect(isUntouched(fresh)).toBe(true);
  expect(isUntouched({ ...fresh, tasks: sampleData('2027-02-01', 'dark', 5).tasks })).toBe(false);
  expect(isUntouched({ ...fresh, settings: { ...fresh.settings, gymStart: '07:00' } })).toBe(false);
  expect(isUntouched({ ...fresh, presets: [] })).toBe(false);
});
