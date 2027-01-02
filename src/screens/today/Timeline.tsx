import { useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { clashNotes, findClashes, type ClashNote } from '../../domain/clashes.ts';
import type { DayEvent } from '../../domain/events.ts';
import { freeGaps } from '../../domain/gaps.ts';
import { dayInterval, formatMinutes, minutesLong, mondayOf, toWallClock, type Interval } from '../../domain/time.ts';
import { timelineRows, type EventState } from '../../domain/timeline.ts';
import type { DateStr, Travel } from '../../domain/types.ts';
import { EventSheet } from './EventSheet.tsx';

interface Props {
  events: DayEvent[];
  date: DateStr;
  now: number;
  travel: Travel;
  /** Shown after the last thing on the day. */
  children?: ReactNode;
}

/** Longer events are taller, within limits. Finished ones are one short line, to leave room for what is ahead. */
function blockHeight(event: DayEvent, date: DateStr, state: EventState): number | undefined {
  if (state === 'past') return undefined;
  const today = { start: Math.max(event.start, dayInterval(date).start), end: event.end };
  return Math.round(Math.min(112, Math.max(64, minutesLong(today) * 0.4)));
}

interface BlockProps {
  event: DayEvent;
  state: EventState;
  date: DateStr;
  notes: ClashNote[];
  onOpen: () => void;
}

function EventRow({ event, state, date, notes, onOpen }: BlockProps) {
  const fromYesterday = event.date < date;
  // A session that is done has nothing left to move.
  const Block = event.done ? 'div' : 'button';
  return (
    <li className={`slot ${state}`}>
      <p className="slot-time">
        <strong>{fromYesterday ? 'Until' : event.startTime}</strong>
        <span className="hidden"> to </span>
        <span>{event.endTime}</span>
      </p>
      <Block className={`block ${event.kind} ${state}`} style={{ minHeight: blockHeight(event, date, state) }} onClick={event.done ? undefined : onOpen}>
        <Icon name={event.kind} />
        <span className="block-text">
          <span className="block-top">
            <strong>{event.title}</strong>
            {event.done && <span className="tag plain"><Icon name="check" size={16} /> Done</span>}
            {state === 'current' && <span className="tag">Now</span>}
            {state !== 'current' && !event.done && <span className="length">{formatMinutes(minutesLong(event))}</span>}
          </span>
          {state !== 'past' && <span>{fromYesterday ? 'From last night' : event.detail}</span>}
          {notes.map((note) => (
            <span key={note.text} className={`clash ${note.kind}`}>
              <Icon name="warning" size={18} /> {note.text}
            </span>
          ))}
        </span>
      </Block>
    </li>
  );
}

function GapRow({ gap, started }: { gap: Interval; started: boolean }) {
  const end = toWallClock(gap.end).time;
  return (
    <li className="slot gap">
      <p>
        {started ? `Free until ${end}` : `Free ${toWallClock(gap.start).time} to ${end}`}
        {!started && <span className="length">{formatMinutes(minutesLong(gap))}</span>}
      </p>
    </li>
  );
}

export function Timeline({ events, date, now, travel, children }: Props) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const open = events.find((event) => event.key === openKey);
  const clashes = findClashes(events, travel);
  return (
    <section className="timeline" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Your day</h2>
      {events.length === 0 ? (
        <div className="empty">
          <p>No lectures, shifts or gym.</p>
          <div className="empty-actions">
            <a className="button quiet" href={`#/shifts/${mondayOf(date)}`}>Add shifts</a>
            <a className="button quiet" href="#/settings/lectures">Add lectures</a>
          </div>
        </div>
      ) : (
        <ol>
          {timelineRows(events, freeGaps(events, date, travel), date, now).map((row) => {
            if (row.kind === 'gap') return <GapRow key={row.key} gap={row.gap} started={row.started} />;
            if (row.kind === 'now') return <li key={row.key} className="slot now"><p className="slot-time">{toWallClock(now).time}</p><span className="hidden">Now</span></li>;
            return (
              <EventRow
                key={row.key}
                event={row.event}
                state={row.state}
                date={date}
                notes={clashNotes(row.event, clashes)}
                onOpen={() => setOpenKey(row.key)}
              />
            );
          })}
        </ol>
      )}
      {children}
      {open && <EventSheet event={open} now={now} onClose={() => setOpenKey(null)} />}
    </section>
  );
}
