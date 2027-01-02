import { describe, expect, it } from 'vitest';
import { isNight, TRACK_HOURS, trackNow, trackPieces } from './dayTrack.ts';
import { emptyData } from './defaults.ts';
import { eventsOn } from './events.ts';
import { freeGaps } from './gaps.ts';
import { summaryParts } from './summary.ts';
import { dueText } from './tasks.ts';
import { formatMinutes, moveEnd, toInstant } from './time.ts';
import { timelineRows } from './timeline.ts';
import type { AppData, Lecture, Shift } from './types.ts';

const MONDAY = '2027-02-01';
const TUESDAY = '2027-02-02';

const lecture = (id: string, start: string, end: string): Lecture => ({
  id, module: id, type: 'lecture', room: '', weekday: 1, start, end,
  firstDate: '2027-01-25', lastDate: '2027-04-23', skippedWeeks: [], cancelledDates: [],
});
const close: Shift = { id: 's', date: MONDAY, start: '17:00', end: '01:00', presetId: 'preset-close', note: '' };
/** A lecture from 10:00 to 11:00 and a close shift. No gym unless a test adds it. */
const withData = (changes: Partial<AppData> = {}): AppData => {
  const data = { ...emptyData(), lectures: [lecture('a', '10:00', '11:00')], shifts: [close], ...changes };
  data.settings.gymPlan = ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'];
  return data;
};

describe('day track', () => {
  it('runs from 06:00 to 02:00, with an hour the same width everywhere', () => {
    expect(TRACK_HOURS).toEqual([
      { label: '06:00', left: 0 }, { label: '12:00', left: 30 }, { label: '18:00', left: 60 }, { label: '00:00', left: 90 },
    ]);
  });

  it('places each event, including one that ends after midnight', () => {
    expect(trackPieces(eventsOn(withData(), MONDAY), MONDAY)).toEqual([
      { key: `lecture-a-${MONDAY}`, kind: 'lecture', left: 20, width: 5 },
      { key: 'shift-s', kind: 'shift', left: 55, width: 40 },
    ]);
  });

  it('cuts off what runs past an end, and leaves out what never reaches the track', () => {
    const night = withData({ lectures: [], shifts: [{ ...close, start: '22:00', end: '06:30' }] });
    expect(trackPieces(eventsOn(night, MONDAY), MONDAY)).toMatchObject([{ left: 80, width: 20 }]);
    const tail = trackPieces(eventsOn(night, TUESDAY), TUESDAY)[0]!;
    expect([tail.left, tail.width]).toEqual([0, expect.closeTo(2.5)]);
    expect(trackPieces(eventsOn(withData({ lectures: [] }), TUESDAY), TUESDAY)).toEqual([]);
  });

  it('puts a shift at the time on the clock on clock-change days', () => {
    const spring = withData({ lectures: [], shifts: [{ ...close, date: '2027-03-28', start: '18:00', end: '00:00' }] });
    expect(trackPieces(eventsOn(spring, '2027-03-28'), '2027-03-28')).toMatchObject([{ left: 60, width: 30 }]);
  });

  it('follows the time of day, and waits at the start before 06:00', () => {
    expect(trackNow(toInstant(MONDAY, '16:00'), MONDAY)).toBe(50);
    expect(trackNow(toInstant(MONDAY, '03:00'), MONDAY)).toBe(0);
    expect(trackNow(toInstant(TUESDAY, '01:00'), MONDAY)).toBe(95);
  });

  it('shows the moon from 21:00 to 06:00', () => {
    expect(['05:59', '06:00', '20:59', '21:00'].map((time) => isNight(toInstant(MONDAY, time)))).toEqual([true, false, false, true]);
  });
});

describe('timeline rows', () => {
  const data = withData();
  const rows = (time: string, date = MONDAY) => {
    const events = eventsOn(data, date);
    const gaps = freeGaps(events, date, data.settings.travel);
    return timelineRows(events, gaps, date, toInstant(MONDAY, time))
      .map((row) => (row.kind === 'event' ? row.state : row.kind === 'gap' ? (row.started ? 'free now' : 'free') : 'now'));
  };

  it('shows where we are between events, then the free time left', () => {
    expect(rows('07:00')).toEqual(['now', 'free', 'ahead', 'free', 'ahead']);
    expect(rows('12:00')).toEqual(['past', 'now', 'free now', 'ahead']);
  });

  it('lets an event that is on say so itself', () => {
    expect(rows('10:30')).toEqual(['current', 'free', 'ahead']);
    expect(rows('18:00')).toEqual(['past', 'current']);
  });

  it('drops last night’s shift once it is over', () => {
    const after = (time: string) =>
      timelineRows(eventsOn(data, TUESDAY), [], TUESDAY, toInstant(TUESDAY, time)).map((row) => row.key);
    expect(after('00:30')).toEqual(['shift-s']);
    expect(after('01:00')).toEqual(['now']);
  });

  it('has no "now" on another day', () => {
    expect(rows('12:00', '2027-02-08')).toEqual(['free', 'ahead', 'free']);
  });
});

describe('words', () => {
  it('says what each part of the summary is about', () => {
    const at = toInstant(MONDAY, '08:00');
    expect(summaryParts(eventsOn(withData(), MONDAY), MONDAY, at)).toEqual([
      { kind: 'lecture', text: '1 lecture' }, { kind: 'shift', text: 'close shift at 17:00' }, { kind: null, text: 'rest day' },
    ]);
    expect(summaryParts([], MONDAY, at)[0]).toEqual({ kind: null, text: 'Nothing on' });
  });

  it('says when a task is due', () => {
    expect([MONDAY, TUESDAY, '2027-02-05', '2027-01-29'].map((due) => dueText(due, MONDAY)))
      .toEqual(['Due today', 'Due tomorrow', 'Due Fri 5 Feb', 'Was due Fri 29 Jan']);
  });

  it('writes lengths of time', () => {
    expect([0, 40, 60, 75, 480].map(formatMinutes)).toEqual(['0 min', '40 min', '1 h', '1 h 15 min', '8 h']);
  });

  it('moves the end with the start, past midnight if needed', () => {
    expect(moveEnd('09:00', '10:00', '14:00')).toBe('15:00');
    expect(moveEnd('12:00', '18:00', '22:00')).toBe('04:00');
    expect(moveEnd('12:00', '18:00', '')).toBe('18:00');
  });
});
