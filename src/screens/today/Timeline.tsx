import { Icon } from '../../components/Icon.tsx';
import { clashNotes, findClashes, type ClashNote } from '../../domain/clashes.ts';
import type { DayEvent } from '../../domain/events.ts';
import { freeGaps } from '../../domain/gaps.ts';
import { dayInterval, minutesLong, toWallClock, type Interval } from '../../domain/time.ts';
import type { DateStr, Travel } from '../../domain/types.ts';

interface Props {
  events: DayEvent[];
  date: DateStr;
  now: number;
  travel: Travel;
}

/** Longer events are taller, within limits. Finished ones shrink to leave room for what is ahead. */
function blockHeight(event: DayEvent, date: DateStr, now: number): number {
  if (event.end <= now || event.done) return 0;
  const today = { start: Math.max(event.start, dayInterval(date).start), end: event.end };
  return Math.round(Math.min(150, Math.max(68, minutesLong(today) * 0.55)));
}

function EventBlock({ event, date, now, notes }: { event: DayEvent; date: DateStr; now: number; notes: ClashNote[] }) {
  const state = event.end <= now || event.done ? 'past' : event.start <= now ? 'current' : 'ahead';
  const fromYesterday = event.date < date;
  return (
    <li className="slot">
      <span className="slot-time">{fromYesterday ? 'Until' : event.startTime}</span>
      <div className={`block ${event.kind} ${state}`} style={{ minHeight: blockHeight(event, date, now) }}>
        <Icon name={event.kind} />
        <div>
          <h3>{event.title}</h3>
          <p>
            {fromYesterday ? `${event.endTime}, from last night` : `${event.startTime} to ${event.endTime}`}
            {event.detail && `. ${event.detail}`}
          </p>
          {notes.map((note) => (
            <p key={note.text} className={`clash ${note.kind}`}>
              <Icon name="warning" size={18} /> {note.text}
            </p>
          ))}
        </div>
        {state === 'current' && <span className="tag">Now</span>}
        {event.done && <span className="tag plain"><Icon name="check" size={16} /> Done</span>}
      </div>
    </li>
  );
}

function GapRow({ gap }: { gap: Interval }) {
  return (
    <li className="slot gap">
      <span className="slot-time" />
      <p>
        Free {toWallClock(gap.start).time} to {toWallClock(gap.end).time}
      </p>
    </li>
  );
}

export function Timeline({ events, date, now, travel }: Props) {
  if (events.length === 0) {
    return (
      <section className="timeline" aria-labelledby="timeline-title">
        <h2 id="timeline-title">Your day</h2>
        <div className="empty">
          <p>No lectures, shifts or gym.</p>
          <div className="empty-actions">
            <a className="button quiet" href="#/settings/shifts">Add shifts</a>
            <a className="button quiet" href="#/settings/lectures">Add lectures</a>
          </div>
        </div>
      </section>
    );
  }
  const clashes = findClashes(events, travel);
  const rows = [
    ...events.map((event) => ({ start: event.start, key: event.key, event })),
    ...freeGaps(events, date, travel).filter((gap) => gap.end > now).map((gap) => ({ start: gap.start, key: `gap-${gap.start}`, gap })),
  ].sort((a, b) => a.start - b.start);
  return (
    <section className="timeline" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Your day</h2>
      <ol>
        {rows.map((row) =>
          'event' in row ? (
            <EventBlock key={row.key} event={row.event} date={date} now={now} notes={clashNotes(row.event, clashes)} />
          ) : (
            <GapRow key={row.key} gap={row.gap} />
          ),
        )}
      </ol>
    </section>
  );
}
