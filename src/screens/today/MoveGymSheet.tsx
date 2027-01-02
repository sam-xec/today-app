import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useData } from '../../db/dataContext.ts';
import { daysToMoveTo, GYM_NAMES, gymOn } from '../../domain/gym.ts';
import { bestGymTime } from '../../domain/gymFit.ts';
import { formatDate, isTime, toWallClock } from '../../domain/time.ts';
import type { DateStr } from '../../domain/types.ts';
import { useGymDay } from './useGymDay.ts';

export function MoveGymSheet({ date, now, onClose }: { date: DateStr; now: number; onClose: () => void }) {
  const { data } = useData();
  const { gym, setTime, moveTo } = useGymDay(date);
  const [start, setStart] = useState(gym.start);
  const today = toWallClock(now).date;
  const days = daysToMoveTo(data, date, today).map((day) => ({ day, type: gymOn(data, day).type, time: bestGymTime(data, day, now) }));

  return (
    <Sheet title="Move gym" onClose={onClose}>
      <form
        className="move-time"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isTime(start)) return;
          onClose();
          setTime(start);
        }}
      >
        <Field label="Another time this day" type="time" required value={start} onChange={(event) => setStart(event.target.value)} />
        <button className="button">Save</button>
      </form>
      {days.length > 0 && (
        <section className="group">
          <h3>Another day this week</h3>
          <ul className="card rows">
            {days.map(({ day, type, time }) => (
              <li key={day}>
                <button
                  className="row-main"
                  onClick={() => {
                    onClose();
                    moveTo(day, time ?? data.settings.gymStart);
                  }}
                >
                  <span>
                    {formatDate(day, { weekday: 'long' })}
                    <small>
                      {time ? `Free at ${time}` : 'No free time found'}
                      {type !== 'rest' && `. Swaps with ${GYM_NAMES[type].toLowerCase()}`}
                    </small>
                  </span>
                  <Icon name="right" size={20} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Sheet>
  );
}
