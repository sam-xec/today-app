import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { emptyData } from '../domain/defaults.ts';
import type { AppData } from '../domain/types.ts';
import { MIGRATIONS, openTodayDb } from './open.ts';
import { change, loadAll, replaceAll, withChange } from './store.ts';

function example(): AppData {
  const data = emptyData();
  data.shifts.push({
    id: 's1', date: '2027-01-04', start: '17:00', end: '01:00', presetId: null, note: '',
  });
  data.tasks.push({
    id: 't1', title: 'Example task', dueDate: null, status: 'later', day: null, order: 0, completedAt: null,
  });
  data.settings.theme = 'dark';
  return data;
}

describe('storage', () => {
  it('gives empty lists and default settings on first use', async () => {
    const db = await openTodayDb({ name: 'today-test-empty' });
    expect(await loadAll(db)).toEqual(emptyData());
    db.close();
  });

  it('gives back exactly what was saved', async () => {
    const db = await openTodayDb({ name: 'today-test-save' });
    await replaceAll(db, example());
    expect(await loadAll(db)).toEqual(example());
    db.close();
  });

  it('keeps the old data if a replace fails half way', async () => {
    const db = await openTodayDb({ name: 'today-test-fail' });
    await replaceAll(db, example());
    const broken = emptyData();
    broken.gymDays.push({ type: 'upper' } as never); // no date, so it has no key
    await expect(replaceAll(db, broken)).rejects.toThrow();
    expect(await loadAll(db)).toEqual(example());
    db.close();
  });

  it('shows the same result on screen as it saves', async () => {
    const db = await openTodayDb({ name: 'today-test-change' });
    await replaceAll(db, example());
    const edited = { ...example().tasks[0]!, title: 'Changed' };
    const added = { ...edited, id: 't2' };
    await change(db, 'tasks', [edited, added]);
    await change(db, 'shifts', [], ['s1']);
    const onScreen = withChange(withChange(example(), 'tasks', [edited, added]), 'shifts', [], ['s1']);
    expect(await loadAll(db)).toEqual(onScreen);
    db.close();
  });

  it('keeps all data when the app updates to a newer database version', async () => {
    const before = await openTodayDb({ name: 'today-test-upgrade' });
    await replaceAll(before, example());
    before.close();

    const ran: number[] = [];
    const next = [
      ...MIGRATIONS.map((step, index): typeof step => (db, tx) => {
        ran.push(index + 1);
        return step(db, tx);
      }),
      () => void ran.push(MIGRATIONS.length + 1),
    ];
    const after = await openTodayDb({ name: 'today-test-upgrade', migrations: next });
    expect(after.version).toBe(MIGRATIONS.length + 1);
    expect(ran).toEqual([MIGRATIONS.length + 1]);
    expect(await loadAll(after)).toEqual(example());
    after.close();
  });
});
