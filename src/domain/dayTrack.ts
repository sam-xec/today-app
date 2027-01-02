import type { DayEvent } from './events.ts';
import { daysBetween, lengthOf, toMinutes, toWallClock } from './time.ts';
import type { DateStr } from './types.ts';

/*
 * The day as one slim bar. Places are percentages along it, using what the
 * clock on the wall says, so every day is drawn the same length.
 */

const DAY = 24 * 60;
/** From 06:00 to 02:00 the next morning, so a late shift fits. */
const FROM = 6 * 60;
const TO = 26 * 60;

/** A time outside the track sits at the nearest end. */
function placeOf(minutes: number): number {
  return Math.min(100, Math.max(0, ((minutes - FROM) * 100) / (TO - FROM)));
}

/** The hours written under the track, and where each one goes. */
export const TRACK_HOURS = [6, 12, 18, 24].map((hour) => ({
  label: `${String(hour % 24).padStart(2, '0')}:00`,
  left: placeOf(hour * 60),
}));

export interface TrackPiece {
  key: string;
  kind: DayEvent['kind'];
  left: number;
  width: number;
}

/** Where each event goes. An event entirely off the track is left out. */
export function trackPieces(events: DayEvent[], date: DateStr): TrackPiece[] {
  return events
    .map(({ key, kind, date: day, startTime, endTime }) => {
      const start = daysBetween(date, day) * DAY + toMinutes(startTime);
      const left = placeOf(start);
      return { key, kind, left, width: placeOf(start + lengthOf(startTime, endTime)) - left };
    })
    .filter((piece) => piece.width > 0);
}

/** When the moon is out rather than the sun. Near enough all year round. */
export function isNight(now: number): boolean {
  const { time } = toWallClock(now);
  return time >= '21:00' || time < '06:00';
}

/** Where now is along this day's track. */
export function trackNow(now: number, date: DateStr): number {
  const wall = toWallClock(now);
  return placeOf(daysBetween(date, wall.date) * DAY + toMinutes(wall.time));
}
