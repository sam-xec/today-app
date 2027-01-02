import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useData } from '../../db/dataContext.ts';
import { gymEvent } from '../../domain/events.ts';
import { GYM_NAMES } from '../../domain/gym.ts';
import { suggestGym } from '../../domain/gymFit.ts';
import { formatDate } from '../../domain/time.ts';
import type { DateStr } from '../../domain/types.ts';
import { MoveGymSheet } from './MoveGymSheet.tsx';
import { useGymDay } from './useGymDay.ts';

const GYM_LOG = 'https://sam-xec.github.io/gymlog-app/';

export function GymCard({ date, now }: { date: DateStr; now: number }) {
  const { data } = useData();
  const { gym, setDone, setTime, moveTo } = useGymDay(date);
  const [moving, setMoving] = useState(false);
  const suggestion = suggestGym(data, date, now);
  const resting = gym.type === 'rest';

  return (
    <section className="gym-card" aria-labelledby="gym-title">
      <h2 id="gym-title">Gym</h2>
      <div className="card padded">
        <div className="gym-head">
          <span className={gym.done ? 'tile done' : 'tile gym'}><Icon name={gym.done ? 'check' : 'gym'} /></span>
          <p>
            <strong>{resting ? 'Rest day' : GYM_NAMES[gym.type]}</strong>
            {!resting && <small>{gym.done ? 'Done' : `${gym.start} to ${gymEvent(data, date, gym.start).endTime}`}</small>}
          </p>
          <a className="text-link" href={GYM_LOG} target="_blank" rel="noopener">
            Open Gym Log <Icon name="out" size={18} />
          </a>
        </div>
        {suggestion && (
          <div className="suggestion">
            {suggestion.kind === 'none' && <p>This doesn’t fit today, and no rest day this week has room.</p>}
            {suggestion.kind === 'time' && (
              <>
                <p>{gym.start} doesn’t fit today. The closest free time is {suggestion.start}.</p>
                <button className="button small" onClick={() => setTime(suggestion.start)}>Use {suggestion.start}</button>
              </>
            )}
            {suggestion.kind === 'day' && (
              <>
                <p>There’s no room today. {formatDate(suggestion.date, { weekday: 'long' })} at {suggestion.start} is free.</p>
                <button className="button small" onClick={() => moveTo(suggestion.date, suggestion.start)}>
                  Move to {formatDate(suggestion.date, { weekday: 'long' })}
                </button>
              </>
            )}
          </div>
        )}
        {!resting && (
          <div className="gym-actions">
            {gym.done ? (
              <button className="button quiet" onClick={() => setDone(false)}>Not done yet</button>
            ) : (
              <>
                <button className="button quiet" onClick={() => setMoving(true)}>Move</button>
                <button className={suggestion ? 'button quiet' : 'button'} onClick={() => setDone(true)}><Icon name="check" size={20} /> Done</button>
              </>
            )}
          </div>
        )}
      </div>
      {moving && <MoveGymSheet date={date} now={now} onClose={() => setMoving(false)} />}
    </section>
  );
}
