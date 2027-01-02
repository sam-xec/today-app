import { DayTrack, TrackHours } from '../../components/DayTrack.tsx';
import { eventsOn, type DayEvent } from '../../domain/events.ts';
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
  // After midnight on a late shift, this is still last night's track.
  const trackDate = current?.date ?? today;
  const when = `${current ? '' : nextDay}${main.startTime} to ${main.endTime}`;
  return (
    <section className="focus" aria-label={current ? 'Now' : 'Next'}>
      <p className="focus-label">{current ? 'Now' : 'Next'}</p>
      <h2>{main.title}</h2>
      <p><span className="sentence">{when}</span> <small>{main.detail}</small></p>
      <div className="focus-times">
        <p>
          <small>{current ? 'Ends in' : 'Starts in'}</small>{' '}
          <strong role="timer">{countdown((current ? main.end : main.start) - now)}</strong>
        </p>
        {leaveAt !== null && (
          <p className="focus-leave">
            <small>{leaveAt <= now ? 'Leave' : leaveIsEstimate ? 'Leave around' : 'Leave by'}</small>{' '}
            <strong>{leaveAt <= now ? 'now' : toWallClock(leaveAt).time}</strong>
          </p>
        )}
      </div>
      {current && next && <p className="focus-then">Then {next.title}, {nextDay}{next.startTime}</p>}
      <DayTrack events={eventsOn(data, trackDate)} date={trackDate} now={now} sky />
      <TrackHours />
    </section>
  );
}
