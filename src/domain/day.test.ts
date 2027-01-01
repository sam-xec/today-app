import { describe, expect, it } from 'vitest';
import { emptyData } from './defaults.ts';
import { eventsOn } from './events.ts';
import { freeGaps } from './gaps.ts';
import { classDates, happensOn, semesterWeeks, setWeekSkipped, sharedSkippedWeeks } from './lectures.ts';
import { countdown, nowAndNext } from './nowNext.ts';
import { copyLastWeek, shiftMinutes, shiftsInWeek } from './shifts.ts';
import { summarise } from './summary.ts';
import { laterTasks, leftoverTasks, moveToLater, newTask, placeToday, reorder, toggleDone, topTasks } from './tasks.ts';
import { toInstant, toWallClock, type Interval } from './time.ts';
import { tripBetween } from './travel.ts';
import type { AppData, Lecture, Shift, Task } from './types.ts';

const MONDAY = '2027-02-01';

const lecture = (changes: Partial<Lecture> = {}): Lecture => ({
  id: 'l1', module: 'EX101', type: 'lecture', room: 'Room 1', weekday: 1, start: '10:00', end: '11:00',
  firstDate: '2027-01-25', lastDate: '2027-04-23', skippedWeeks: [], cancelledDates: [], ...changes,
});
const shift = (changes: Partial<Shift> = {}): Shift => ({
  id: 's1', date: MONDAY, start: '17:00', end: '01:00', presetId: 'preset-close', note: '', ...changes,
});
/** Made-up data with no gym plan, so these tests only see lectures and shifts. */
const withData = (changes: Partial<AppData>): AppData => {
  const data = emptyData();
  data.settings.gymPlan = ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'];
  return { ...data, ...changes };
};
const clock = (gaps: Interval[]) =>
  gaps.map((gap) => `${toWallClock(gap.start).time}-${toWallClock(gap.end).time}`);

describe('lectures', () => {
  it('happens weekly between the semester dates', () => {
    expect(happensOn(lecture(), '2027-01-25')).toBe(true);
    expect(happensOn(lecture(), '2027-01-18')).toBe(false);
    expect(happensOn(lecture(), '2027-04-26')).toBe(false);
    expect(happensOn(lecture(), '2027-02-02')).toBe(false);
  });

  it('leaves out skipped weeks and cancelled classes only', () => {
    const changed = lecture({ weekday: 3, skippedWeeks: ['2027-02-08'], cancelledDates: ['2027-02-17'] });
    expect(['2027-02-03', '2027-02-10', '2027-02-17', '2027-02-24'].map((d) => happensOn(changed, d)))
      .toEqual([true, false, false, true]);
  });

  it('keeps its time after the clocks change', () => {
    const [event] = eventsOn(withData({ lectures: [lecture()] }), '2027-03-29');
    expect(event!.start).toBe(Date.parse('2027-03-29T09:00Z'));
  });

  it('lists class dates from the first matching weekday', () => {
    expect(classDates(lecture({ weekday: 3, lastDate: '2027-02-10' })))
      .toEqual(['2027-01-27', '2027-02-03', '2027-02-10']);
  });

  it('skips a week for every class at once', () => {
    const both = setWeekSkipped([lecture(), lecture({ id: 'l2' })], MONDAY, true);
    expect(sharedSkippedWeeks(both)).toEqual([MONDAY]);
    expect(sharedSkippedWeeks(setWeekSkipped(both, MONDAY, false))).toEqual([]);
    expect(semesterWeeks(both)[0]).toBe('2027-01-25');
  });
});

describe('shifts', () => {
  it('shows a night shift on both days it touches', () => {
    const data = withData({ shifts: [shift()] });
    expect(eventsOn(data, MONDAY)).toHaveLength(1);
    expect(eventsOn(data, '2027-02-02')[0]!.key).toBe('shift-s1');
    expect(eventsOn(data, '2027-02-03')).toHaveLength(0);
  });

  it('does not show on the next day if it ends exactly at midnight', () => {
    expect(eventsOn(withData({ shifts: [shift({ end: '00:00' })] }), '2027-02-02')).toHaveLength(0);
  });

  it('counts a Sunday night shift in the week it starts', () => {
    const sunday = [shift({ date: '2027-02-07' })];
    expect(shiftMinutes(shiftsInWeek(sunday, MONDAY))).toBe(480);
    expect(shiftsInWeek(sunday, '2027-02-08')).toHaveLength(0);
  });

  it('copies last week on seven days with new ids', () => {
    expect(copyLastWeek([shift()], '2027-02-10', () => 'new')).toEqual([shift({ id: 'new', date: '2027-02-08' })]);
  });
});

describe('travel and free gaps', () => {
  const travel = { ...emptyData().settings.travel, homeToUni: 40, homeToWork: 10 };

  it('uses the longer trip from home when a trip is not set', () => {
    expect(tripBetween(travel, 'uni', 'work')).toEqual({ minutes: 40, estimate: true });
    expect(tripBetween({ ...travel, uniToWork: 25 }, 'work', 'uni')).toEqual({ minutes: 25, estimate: false });
    expect(tripBetween(travel, 'uni', 'uni').minutes).toBe(0);
  });

  it('takes travel off each gap, including a trip home when there is time for one', () => {
    const events = eventsOn(withData({ lectures: [lecture()], shifts: [shift()] }), MONDAY);
    expect(clock(freeGaps(events, MONDAY, travel))).toEqual(['08:00-09:20', '11:40-16:50']);
  });

  it('starts the morning from home after a night shift, as the countdown does', () => {
    const trips = { ...travel, homeToUni: 35, uniToWork: 90 };
    const data = withData({ lectures: [lecture()], shifts: [shift({ date: '2027-01-31' })] });
    expect(clock(freeGaps(eventsOn(data, MONDAY), MONDAY, trips))[0]).toBe('08:00-09:25');
  });

  it('gives back the time of a gym session done early', () => {
    const data = emptyData();
    data.gymDays = [{ date: MONDAY, type: 'upper', start: '15:00', done: true }];
    expect(clock(freeGaps(eventsOn(data, MONDAY), MONDAY, travel))).toEqual([]);
    data.shifts = [shift()];
    expect(clock(freeGaps(eventsOn(data, MONDAY), MONDAY, travel))).toEqual(['08:00-16:50']);
  });

  it('copes with overlapping events that end out of order', () => {
    const lectures = [lecture({ start: '09:00', end: '15:00' }), lecture({ id: 'l2', start: '10:00', end: '11:00' })];
    const events = eventsOn(withData({ lectures }), MONDAY);
    expect(clock(freeGaps(events, MONDAY, emptyData().settings.travel))).toEqual(['08:00-09:00', '15:00-22:00']);
  });
});

describe('now and next', () => {
  const data = withData({ lectures: [lecture()], shifts: [shift()] });
  data.settings.travel = { ...data.settings.travel, homeToUni: 40, homeToWork: 10 };
  const at = (time: string, date = MONDAY) => nowAndNext(data, toInstant(date, time));
  const leave = (time: string) => toWallClock(at(time).leaveAt!).time;

  it('finds what is on and what follows', () => {
    expect(at('09:00').now).toBeNull();
    expect(at('09:00').next!.kind).toBe('lecture');
    expect(at('10:30').now!.kind).toBe('lecture');
    expect(at('10:30').next!.kind).toBe('shift');
    expect(at('11:00').now).toBeNull();
  });

  it('still shows a night shift as now after midnight', () => {
    expect(at('00:30', '2027-02-02').now!.kind).toBe('shift');
  });

  it('works out when to leave, allowing for a trip home in a long gap', () => {
    expect(leave('09:00')).toBe('09:20');
    expect(leave('12:00')).toBe('16:50');
  });

  it('goes straight there when the gap is short', () => {
    const tight = withData({ lectures: [lecture({ start: '15:00', end: '16:30' })], shifts: [shift()] });
    tight.settings.travel = data.settings.travel;
    const result = nowAndNext(tight, toInstant(MONDAY, '15:30'));
    expect(toWallClock(result.leaveAt!).time).toBe('16:20');
    expect(result.leaveIsEstimate).toBe(true);
  });

  it('writes time left in short words', () => {
    const minutes = (value: number) => countdown(value * 60_000);
    expect([minutes(4320), minutes(200), minutes(120), minutes(12), countdown(245_000)])
      .toEqual(['3 days', '3 h 20 min', '2 h', '12 min', '4:05']);
  });
});

describe('summary', () => {
  const line = (changes: Partial<AppData>, date = MONDAY, time = '00:30') =>
    summarise(eventsOn(withData(changes), date), date, toInstant(date, time));
  it('says what the day holds', () => {
    expect(line({ lectures: [lecture(), lecture({ id: 'l2', start: '12:00', end: '13:00' })], shifts: [shift()] }))
      .toBe('2 lectures, close shift at 17:00, rest day');
    expect(line({ lectures: [lecture(), lecture({ id: 'l2', type: 'lab' })] })).toBe('2 classes, rest day');
    expect(line({ lectures: [lecture({ type: 'lab' })] })).toBe('1 lab, rest day');
    expect(line({ shifts: [shift()] }, '2027-02-02')).toBe('Close shift until 01:00, rest day');
    expect(line({ shifts: [shift()] }, '2027-02-02', '08:00')).toBe('Nothing on, rest day');
    expect(line({})).toBe('Nothing on, rest day');
  });
});

describe('top 3', () => {
  const add = (tasks: Task[], title: string) => [...tasks, placeToday(tasks, newTask(title, title), MONDAY)];
  const four = ['a', 'b', 'c', 'd'].reduce(add, [] as Task[]);

  it('sends a fourth task to Later', () => {
    expect(topTasks(four, MONDAY).map((task) => task.id)).toEqual(['a', 'b', 'c']);
    expect(laterTasks(four).map((task) => task.id)).toEqual(['d']);
  });

  it('keeps the slot of a finished task, and can undo it', () => {
    const done = toggleDone(four[0]!, 5);
    expect(topTasks([done, ...four.slice(1)], MONDAY)).toHaveLength(3);
    expect(toggleDone(done, 9)).toEqual(four[0]);
  });

  it('frees the slot when a task moves to Later', () => {
    const moved = moveToLater(four, four[0]!);
    expect(topTasks([moved, ...four.slice(1)], MONDAY)).toHaveLength(2);
  });

  it('never loses a task left unfinished from an earlier day', () => {
    expect(leftoverTasks(four, '2027-02-02').map((task) => task.id)).toEqual(['a', 'b', 'c']);
    expect(leftoverTasks(four, MONDAY)).toHaveLength(0);
  });

  it('reorders a list and only returns what moved', () => {
    const list = ['a', 'b', 'c', 'd'].map((id, order) => ({ ...newTask(id, id), order }));
    const changed = reorder(list, 0, 2);
    expect(changed.map((task) => [task.id, task.order])).toEqual([['b', 0], ['c', 1], ['a', 2]]);
    expect(reorder(list, 1, 1)).toEqual([]);
  });
});
