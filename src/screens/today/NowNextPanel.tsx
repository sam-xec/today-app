import type { DayEvent } from '../../domain/events.ts';
import { countdown, nowAndNext } from '../../domain/nowNext.ts';
import { addDays, formatDate, toWallClock } from '../../domain/time.ts';
import type { AppData, DateStr } from '../../domain/types.ts';

function dayWord(event: DayEvent, today: DateStr): string {
  if (event.date === today) return '';
  if (event.date === addDays(today, 1)) return 'tomorrow ';
  return `${formatDate(event.date, { weekday: 'long' })} `;
}

export function NowNextPanel({ data, now }: { data: AppData; now: number }) {
  const today = toWallClock(now).date;
  const { now: current, next, leaveAt, leaveIsEstimate } = nowAndNext(data, now);
  if (!current && !next) return null;

  const main = current ?? next!;
  const nextDay = next ? dayWord(next, today) : '';
  const leave = leaveAt !== null && (
    <p className="focus-leave">
      {leaveAt > now
        ? `Leave by ${toWallClock(leaveAt).time}${leaveIsEstimate ? ' (estimate)' : ''}`
        : 'Time to leave'}
    </p>
  );

  const when = `${current ? '' : nextDay}${main.startTime} to ${main.endTime}`;
  return (
    <section className="focus" aria-label={current ? 'Now' : 'Next'}>
      <p className="focus-label">{current ? 'Now' : 'Next'}</p>
      <h2>{main.title}</h2>
      <p className="sentence">{[when, main.detail].filter(Boolean).join('. ')}</p>
      <p className="focus-count">
        <small>{current ? 'Ends in' : 'Starts in'}</small>
        <strong role="timer">{countdown((current ? main.end : main.start) - now)}</strong>
      </p>
      {((current && next) || leave) && (
        <div className="focus-then">
          {current && next && <p>Then {next.title}, {nextDay}{next.startTime}</p>}
          {leave}
        </div>
      )}
    </section>
  );
}
