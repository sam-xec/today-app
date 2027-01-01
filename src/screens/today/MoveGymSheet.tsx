import { useState } from 'react';
import { Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { useData } from '../../db/dataContext.ts';
import { GYM_NAMES, gymOn } from '../../domain/gym.ts';
import { bestGymTime } from '../../domain/gymFit.ts';
import { formatDate, isTime, toWallClock, weekDates } from '../../domain/time.ts';
import type { DateStr, TimeStr } from '../../domain/types.ts';

interface Props {
  date: DateStr;
  now: number;
  onTime: (start: TimeStr) => void;
  onDay: (date: DateStr, start: TimeStr) => void;
  onClose: () => void;
}

export function MoveGymSheet({ date, now, onTime, onDay, onClose }: Props) {
  const { data } = useData();
  const [start, setStart] = useState(gymOn(data, date).start);
  const today = toWallClock(now).date;
  const days = weekDates(date)
    .filter((day) => day !== date && day >= today && !gymOn(data, day).done)
    .map((day) => ({ day, type: gymOn(data, day).type, time: bestGymTime(data, day, now) }));

  return (
    <Sheet title="Move gym" onClose={onClose}>
      <form
        className="move-time"
        onSubmit={(event) => {
          event.preventDefault();
          if (isTime(start)) onTime(start);
        }}
      >
        <Field label="Another time this day" type="time" required value={start} onChange={(event) => setStart(event.target.value)} />
        <button className="button">Save</button>
      </form>
      {days.length > 0 && (
        <section className="group">
          <h3>Another day this week</h3>
          <ul className="rows">
            {days.map(({ day, type, time }) => (
              <li key={day}>
                <button className="row-main" onClick={() => onDay(day, time ?? data.settings.gymStart)}>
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
