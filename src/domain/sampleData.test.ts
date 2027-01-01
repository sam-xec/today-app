import { expect, it } from 'vitest';
import { makeBackup, readBackup } from './backup.ts';
import { eventsOn } from './events.ts';
import { sampleData } from './sampleData.ts';
import { weekDates } from './time.ts';

it('sample data is valid and has something on every day of the week', () => {
  for (const today of weekDates('2027-02-01')) {
    const data = sampleData(today, 'auto', 0);
    expect(eventsOn(data, today).length).toBeGreaterThan(0);
    expect(readBackup(makeBackup(data, 0))).toMatchObject({ ok: true, data });
  }
});
