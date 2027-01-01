import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { gymEvent } from '../../domain/events.ts';
import { GYM_NAMES, gymOn, moveGym, tidyGymDays } from '../../domain/gym.ts';
import { suggestGym } from '../../domain/gymFit.ts';
import { formatDate } from '../../domain/time.ts';
import type { DateStr, GymDay, TimeStr } from '../../domain/types.ts';
import { MoveGymSheet } from './MoveGymSheet.tsx';

const GYM_LOG = 'https://sam-xec.github.io/gymlog-app/';

export function GymCard({ date, now }: { date: DateStr; now: number }) {
  const { data, change } = useData();
  const toast = useToast();
  const [moving, setMoving] = useState(false);
  const gym = gymOn(data, date);
  const savedStart = data.gymDays.find((day) => day.date === date)?.start ?? null;
  const suggestion = suggestGym(data, date, now);

  /** Saves new gym days, with an undo that puts back exactly what was there. */
  const save = async (days: GymDay[], message?: string) => {
    const dates = days.map((day) => day.date);
    const before = data.gymDays.filter((day) => dates.includes(day.date));
    const tidy = tidyGymDays(data.settings, days);
    const saved = await change('gymDays', tidy.save, tidy.remove);
    if (saved && message) {
      toast(message, { label: 'Undo', run: () => void change('gymDays', before, dates) });
    }
  };
  const setTime = (start: TimeStr) => {
    setMoving(false);
    void save([{ ...gym, start }], `Gym is now at ${start}.`);
  };
  const moveTo = (to: DateStr, start: TimeStr) => {
    setMoving(false);
    void save(moveGym(data, date, to, start), `Moved to ${formatDate(to, { weekday: 'long' })} at ${start}.`);
  };

  const link = (
    <a className="text-link" href={GYM_LOG} target="_blank" rel="noopener">
      Open Gym Log <Icon name="out" size={18} />
    </a>
  );

  if (gym.type === 'rest') {
    return (
      <section className="gym-card rest" aria-labelledby="gym-title">
        <h2 id="gym-title">Gym</h2>
        <div className="between"><p>Rest day</p>{link}</div>
      </section>
    );
  }
  return (
    <section className="gym-card" aria-labelledby="gym-title">
      <h2 id="gym-title">Gym</h2>
      <div className="between">
        <p className="gym-type">
          <strong>{GYM_NAMES[gym.type]}</strong>
          <span>{gym.done ? 'Done' : `${gym.start} to ${gymEvent(data, date, gym.start).endTime}`}</span>
        </p>
        {link}
      </div>
      {suggestion && (
        <div className="suggestion">
          {suggestion.kind === 'none' && <p>This doesn’t fit today, and no rest day this week has room.</p>}
          {suggestion.kind === 'time' && (
            <>
              <p>{gym.start} doesn’t fit today. The closest free time is {suggestion.start}.</p>
              <button className="button quiet small" onClick={() => setTime(suggestion.start)}>Use {suggestion.start}</button>
            </>
          )}
          {suggestion.kind === 'day' && (
            <>
              <p>There’s no room today. {formatDate(suggestion.date, { weekday: 'long' })} at {suggestion.start} is free.</p>
              <button className="button quiet small" onClick={() => moveTo(suggestion.date, suggestion.start)}>
                Move to {formatDate(suggestion.date, { weekday: 'long' })}
              </button>
            </>
          )}
        </div>
      )}
      <div className="gym-actions">
        {gym.done ? (
          <button className="button quiet" onClick={() => void save([{ ...gym, start: savedStart, done: false }])}>Not done yet</button>
        ) : (
          <>
            <button className="button" onClick={() => void save([{ ...gym, start: savedStart, done: true }])}><Icon name="check" size={20} /> Done</button>
            <button className="button quiet" onClick={() => setMoving(true)}>Move</button>
          </>
        )}
      </div>
      {moving && <MoveGymSheet date={date} now={now} onTime={setTime} onDay={moveTo} onClose={() => setMoving(false)} />}
    </section>
  );
}
