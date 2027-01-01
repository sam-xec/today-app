/* eslint-disable @typescript-eslint/no-explicit-any -- these tests damage data on purpose */
import { describe, expect, it } from 'vitest';
import { afterBackup, compareData, makeBackup, readBackup, shouldRemind, snoozeReminder, startReminder } from './backup.ts';
import { emptyData } from './defaults.ts';
import type { AppData } from './types.ts';

const NOW = Date.parse('2027-02-01T09:00Z');
const DAY = 86_400_000;

function full(): AppData {
  const data = emptyData();
  data.lectures.push({
    id: 'l', module: 'EX101 “Síntéis”', type: 'lab', room: 'A1', weekday: 2, start: '09:00', end: '11:00',
    firstDate: '2027-01-25', lastDate: '2027-04-23', skippedWeeks: ['2027-03-15'], cancelledDates: ['2027-02-02'],
  });
  data.shifts.push({ id: 's', date: '2027-02-01', start: '17:00', end: '01:00', presetId: 'preset-close', note: 'Example' });
  data.tasks.push({ id: 't', title: 'Example', dueDate: '2027-02-03', status: 'done', day: '2027-02-01', order: 4, completedAt: NOW });
  data.gymDays.push({ date: '2027-02-01', type: 'cardio', start: null, done: true });
  data.settings = { ...afterBackup(data.settings, NOW), theme: 'dark', busyWeeks: ['2027-02-01'] };
  return data;
}
const problem = (file: string) => {
  const result = readBackup(file);
  return result.ok ? null : result.problem;
};
/** A valid backup with one thing changed. */
const broken = (edit: (data: Record<string, never>) => void) => {
  const file = JSON.parse(makeBackup(full(), NOW));
  edit(file.data);
  return JSON.stringify(file);
};

describe('backup', () => {
  it('reads back exactly what was written', () => {
    const result = readBackup(makeBackup(full(), NOW));
    expect(result).toEqual({ ok: true, data: full(), exportedAt: '2027-02-01T09:00:00.000Z' });
  });

  it('refuses files that are not usable backups', () => {
    expect(problem('{"app":"today","for')).toContain('damaged');
    expect(problem('')).toContain('damaged');
    for (const other of ['null', '[]', '"text"', '{"app":"gymlog","format":1}']) {
      expect(problem(other)).toBe('This file is not a backup from Today.');
    }
    expect(problem('{"app":"today","format":99,"data":{}}')).toContain('newer version');
    expect(problem('{"app":"today","format":1}')).toBe('Part of this backup is damaged.');
  });

  it.each([
    ['shifts[0].start', (data: any) => (data.shifts[0].start = '25:00')],
    ['shifts[0].date', (data: any) => (data.shifts[0].date = '2027-02-30')],
    ['lectures[0].weekday', (data: any) => (data.lectures[0].weekday = 8)],
    ['tasks', (data: any) => data.tasks.push(data.tasks[0])],
    ['gymDays', (data: any) => delete data.gymDays],
    ['lectures[0]', (data: any) => (data.lectures[0].firstDate = '0202-01-25')],
    ['lectures[0]', (data: any) => (data.lectures[0].end = '08:00')],
    ['settings.gymPlan', (data: any) => data.settings.gymPlan.pop()],
    ['settings.travel.homeToUni', (data: any) => (data.settings.travel.homeToUni = -5)],
  ])('names the damaged part: %s', (path, edit) => {
    expect(problem(broken(edit))).toBe(`Part of this backup is damaged (${path}).`);
  });

  it('fills in settings that an older backup does not have', () => {
    const result = readBackup(broken((data: any) => delete data.settings.usingSample));
    expect(result.ok && result.data).toEqual(full());
  });

  it('leaves out fields it does not know', () => {
    const result = readBackup(broken((data: any) => (data.shifts[0].extra = 'x')));
    expect(result.ok && result.data).toEqual(full());
  });

  it('counts what an import would change', () => {
    const next = full();
    next.shifts[0] = { ...next.shifts[0]!, end: '00:00' };
    next.tasks = [];
    next.gymDays.push({ date: '2027-02-02', type: 'rest', start: null, done: false });
    expect(compareData(full(), next)).toEqual({
      settings: false,
      lists: [
        { label: 'Shifts', added: 0, changed: 1, removed: 0 },
        { label: 'Tasks', added: 0, changed: 0, removed: 1 },
        { label: 'Gym days', added: 1, changed: 0, removed: 0 },
      ],
    });
    expect(compareData(full(), full()).lists).toEqual([]);
  });
});

describe('backup reminder', () => {
  const at = (settings: AppData['settings'], days: number) => shouldRemind({ ...full(), settings }, NOW + days * DAY);
  it('waits 14 days, and 3 more after "Not now"', () => {
    const settings = startReminder(emptyData().settings, NOW);
    expect([at(settings, 13), at(settings, 14)]).toEqual([false, true]);
    const snoozed = snoozeReminder(settings, NOW + 14 * DAY);
    expect([at(snoozed, 16), at(snoozed, 17)]).toEqual([false, true]);
    expect(at(afterBackup(settings, NOW + 14 * DAY), 20)).toBe(false);
  });
  it('says nothing when there is nothing to back up', () => {
    expect(shouldRemind({ ...emptyData(), settings: startReminder(emptyData().settings, 0) }, NOW)).toBe(false);
  });
});
