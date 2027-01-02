import { isNight, TRACK_HOURS, trackNow, trackPieces } from '../domain/dayTrack.ts';
import type { DayEvent } from '../domain/events.ts';
import type { DateStr } from '../domain/types.ts';

/** The hours that go above or below a track of the same width. */
export function TrackHours() {
  return (
    <div className="track-hours" aria-hidden="true">
      {TRACK_HOURS.map((hour) => <span key={hour.label} style={{ left: `${hour.left}%` }}>{hour.label}</span>)}
    </div>
  );
}

interface Props {
  events: DayEvent[];
  date: DateStr;
  now: number;
  /** Shows the sun, or the moon at night, where we are in the day. */
  sky?: boolean;
}

/**
 * The shape of a day as one slim bar. What has passed is faded.
 * It is only a picture: the same facts are always in words nearby.
 */
export function DayTrack({ events, date, now, sky = false }: Props) {
  const place = trackNow(now, date);
  return (
    <div className="track" aria-hidden="true">
      {sky && (
        <div className="track-sky">
          <i className={isNight(now) ? 'moon' : 'sun'} style={{ left: `clamp(0.875rem, ${place}%, 100% - 0.875rem)` }} />
        </div>
      )}
      <div className="track-bar">
        {trackPieces(events, date).map((piece) => (
          <i key={piece.key} className={piece.kind} style={{ left: `${piece.left}%`, width: `${piece.width}%` }} />
        ))}
        <b style={{ width: `${place}%` }} />
      </div>
    </div>
  );
}
