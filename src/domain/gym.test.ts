import { describe, expect, it } from 'vitest';
import { clashNotes, findClashes } from './clashes.ts';
import { emptyData } from './defaults.ts';
import { eventsOn } from './events.ts';
import { daysToMoveTo, gymOn, gymWeek, moveGym, setBusyWeek, tidyGymDays } from './gym.ts';
import { bestGymTime, suggestGym } from './gymFit.ts';
import { nowAndNext } from './nowNext.ts';
import { summarise } from './summary.ts';
import { toInstant } from './time.ts';
import type { AppData, Shift } from './types.ts';

const MONDAY = '2027-02-01'; // Upper in the default plan
const WEDNESDAY = '2027-02-03'; // Rest in the default plan
const MORNING = toInstant(MONDAY, '06:00');

const shift = (date: string, start: string, end: string): Shift => ({
  id: `${date}-${start}`, date, start, end, presetId: null, note: '',
});
const withShifts = (...shifts: Shift[]): AppData => ({ ...emptyData(), shifts });
/** What the app stores after gym days change. */
const apply = (data: AppData, days: AppData['gymDays']): AppData => ({
  ...data,
  gymDays: [...data.gymDays.filter((old) => !days.some((day) => day.date === old.date)), ...days],
});

describe('gym plan', () => {
  it('drops to two sessions for one busy week only', () => {
    const data = emptyData();
    data.settings = setBusyWeek(data.settings, WEDNESDAY, true);
    expect(gymWeek(data, MONDAY).target).toBe(2);
    expect(gymWeek(data, '2027-02-08').target).toBe(4);
    expect(gymWeek({ ...data, settings: setBusyWeek(data.settings, MONDAY, false) }, MONDAY).target).toBe(4);
  });

  it('counts sessions done', () => {
    const data = apply(emptyData(), [{ date: MONDAY, type: 'upper', start: null, done: true }]);
    expect(gymWeek(data, MONDAY)).toEqual({ done: 1, target: 4 });
  });

  it('moves a session to a rest day, and swaps with a training day', () => {
    const moved = apply(emptyData(), moveGym(emptyData(), MONDAY, WEDNESDAY, '10:00'));
    expect([gymOn(moved, MONDAY).type, gymOn(moved, WEDNESDAY).type]).toEqual(['rest', 'upper']);
    expect(gymOn(moved, WEDNESDAY).start).toBe('10:00');
    const swapped = apply(emptyData(), moveGym(emptyData(), MONDAY, '2027-02-02', '18:00'));
    expect([gymOn(swapped, MONDAY).type, gymOn(swapped, '2027-02-02').type]).toEqual(['lower', 'upper']);
  });

  it('only keeps real differences, so plan changes still reach other days', () => {
    const { settings } = emptyData();
    const day = (changes: object) => ({ date: MONDAY, type: 'upper' as const, start: null, done: false, ...changes });
    expect(tidyGymDays(settings, [day({})])).toEqual({ save: [], remove: [MONDAY] });
    expect(tidyGymDays(settings, [day({ start: '15:45' })]).save).toEqual([day({ type: null, start: '15:45' })]);
    expect(tidyGymDays(settings, [day({ done: true })]).save).toEqual([day({ done: true })]);
    const busy = apply({ ...emptyData(), settings: setBusyWeek(settings, MONDAY, true) },
      [{ date: '2027-02-02', type: null, start: '15:45', done: false }]);
    expect(gymOn(busy, '2027-02-02').type).toBe('rest');
  });

  it('only offers days where moving changes something', () => {
    // Monday is upper, Tuesday lower, Thursday upper, Friday lower.
    expect(daysToMoveTo(emptyData(), MONDAY, MONDAY)).toEqual(['2027-02-02', WEDNESDAY, '2027-02-05', '2027-02-06', '2027-02-07']);
    expect(daysToMoveTo(emptyData(), MONDAY, WEDNESDAY)).toEqual([WEDNESDAY, '2027-02-06', '2027-02-07']);
  });

  it('is in the summary, and a finished session is no longer next', () => {
    const data = emptyData();
    expect(summarise(eventsOn(data, MONDAY), MONDAY, MORNING)).toBe('Nothing on, upper day');
    expect(nowAndNext(data, MORNING).next!.key).toBe(`gym-${MONDAY}`);
    const done = apply(data, [{ date: MONDAY, type: 'upper', start: null, done: true }]);
    expect(nowAndNext(done, MORNING).next!.key).toBe('gym-2027-02-02');
  });
});

describe('gym suggestions', () => {
  it('says nothing when the session fits, is done, or is a rest day', () => {
    expect(suggestGym(emptyData(), MONDAY, MORNING)).toBeNull();
    expect(suggestGym(emptyData(), WEDNESDAY, MORNING)).toBeNull();
    const done = apply(withShifts(shift(MONDAY, '17:00', '23:00')), [{ date: MONDAY, type: 'upper', start: null, done: true }]);
    expect(suggestGym(done, MONDAY, MORNING)).toBeNull();
  });

  it('suggests the free time closest to the usual one, allowing for travel', () => {
    const data = withShifts(shift(MONDAY, '17:00', '23:00'));
    expect(suggestGym(data, MONDAY, MORNING)).toEqual({ kind: 'time', start: '15:45' });
    data.settings.travel = { ...data.settings.travel, workToGym: 20 };
    expect(suggestGym(data, MONDAY, MORNING)).toEqual({ kind: 'time', start: '15:15' });
  });

  it('never suggests a time that has passed', () => {
    const data = withShifts(shift(MONDAY, '17:00', '23:00'));
    expect(bestGymTime(data, MONDAY, toInstant(MONDAY, '15:50'))).toBeNull();
  });

  it('suggests the next rest day when today is full', () => {
    const data = withShifts(shift(MONDAY, '07:00', '23:00'), shift(WEDNESDAY, '07:00', '23:00'));
    expect(suggestGym(data, MONDAY, MORNING)).toEqual({ kind: 'day', date: '2027-02-06', start: '18:00' });
  });

  it('says so when nothing fits all week', () => {
    const days = [MONDAY, WEDNESDAY, '2027-02-06', '2027-02-07'];
    expect(suggestGym(withShifts(...days.map((day) => shift(day, '07:00', '23:00'))), MONDAY, MORNING))
      .toEqual({ kind: 'none' });
  });
});

describe('clashes', () => {
  const lecture = {
    id: 'l', module: 'EX101', type: 'lecture' as const, room: '', weekday: 3 as const, start: '16:00', end: '18:00',
    firstDate: '2027-01-25', lastDate: '2027-04-23', skippedWeeks: [], cancelledDates: [],
  };
  const clashesFor = (data: AppData) => findClashes(eventsOn(data, WEDNESDAY), data.settings.travel);

  it('finds a shift that overlaps a lecture, and names the other one on each', () => {
    const data = { ...withShifts(shift(WEDNESDAY, '17:00', '01:00')), lectures: [lecture] };
    const clashes = clashesFor(data);
    expect(clashes.map((clash) => clash.kind)).toEqual(['overlap']);
    expect(clashNotes(clashes[0]!.first, clashes)[0]!.text).toBe('Overlaps Shift');
    expect(clashNotes(clashes[0]!.second, clashes)[0]!.text).toBe('Overlaps EX101');
  });

  it('finds too little travel time, but allows touching events in one place', () => {
    const data = { ...withShifts(shift(WEDNESDAY, '18:20', '23:00')), lectures: [lecture, { ...lecture, id: 'm', start: '15:00', end: '16:00' }] };
    data.settings.travel = { ...data.settings.travel, uniToWork: 35 };
    const clashes = clashesFor(data);
    expect(clashes).toHaveLength(1);
    expect(clashNotes(clashes[0]!.second, clashes)[0]!.text).toBe('20 min to get here, the trip takes 35');
  });

  it('finds a late shift that runs into the next morning', () => {
    const data = { ...withShifts(shift('2027-02-02', '22:00', '16:30')), lectures: [lecture] };
    expect(clashesFor(data)).toHaveLength(1);
  });
});
