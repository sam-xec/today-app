import { DayTrack, TrackHours } from '../../components/DayTrack.tsx';
import { Switch } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { findClashes } from '../../domain/clashes.ts';
import { eventsOn } from '../../domain/events.ts';
import { GYM_NAMES, gymOn, gymWeek, isBusyWeek, openGymDays, setBusyWeek } from '../../domain/gym.ts';
import { shiftMinutes, shiftsInWeek } from '../../domain/shifts.ts';
import { addDays, formatDate, mondayOf, toWallClock, weekDates } from '../../domain/time.ts';
import type { AppData, DateStr } from '../../domain/types.ts';
import { dayLink } from './dayLink.ts';

const short = (date: DateStr) => formatDate(date, { day: 'numeric', month: 'short' });

function DayRow({ data, date, now }: { data: AppData; date: DateStr; now: number }) {
  // A shift from the night before is shown on the day it started.
  const all = eventsOn(data, date);
  const events = all.filter((event) => event.date === date);
  const classes = events.filter((event) => event.kind === 'lecture').length;
  const shifts = events.filter((event) => event.kind === 'shift');
  const gym = gymOn(data, date);
  const clashes = findClashes(all, data.settings.travel);
  const overlap = clashes.some((clash) => clash.kind === 'overlap');
  const today = toWallClock(now).date;
  return (
    <li className={date === today ? 'is-today' : date < today ? 'is-past' : undefined}>
      <a href={dayLink(date, today)}>
        <span className="week-day">
          {formatDate(date, { weekday: 'short' })} <strong>{formatDate(date, { day: 'numeric' })}</strong>
          {date === today && <span className="hidden"> Today</span>}
        </span>
        <span className="week-facts">
          <DayTrack events={events} date={date} now={now} />
          <span className="chips">
            {classes > 0 && (
              <span className="chip lecture"><Icon name="lecture" size={16} /> {classes} {classes === 1 ? 'class' : 'classes'}</span>
            )}
            {shifts.map((shift) => (
              <span key={shift.key} className="chip shift"><Icon name="shift" size={16} /> {shift.startTime} to {shift.endTime}</span>
            ))}
            {gym.type !== 'rest' && (
              <span className="chip gym"><Icon name={gym.done ? 'check' : 'gym'} size={16} /> {GYM_NAMES[gym.type]}{gym.done && ' done'}</span>
            )}
            {events.length === 0 && <span className="chip">Free</span>}
            {clashes.length > 0 && (
              <span className={`clash ${overlap ? 'overlap' : 'tight'}`}>
                <Icon name="warning" size={16} /> {overlap ? 'Clash' : 'Tight travel'}
              </span>
            )}
          </span>
        </span>
      </a>
    </li>
  );
}

export function WeekScreen({ date }: { date: DateStr | null }) {
  const { data, change, saveSettings, latest } = useData();
  const toast = useToast();
  const now = useNow();
  const today = toWallClock(now).date;
  const monday = mondayOf(date ?? today);
  const thisWeek = mondayOf(today);
  const days = weekDates(monday);
  const shifts = shiftsInWeek(data.shifts, monday);
  const gym = gymWeek(data, monday);
  const busySessions = data.settings.busyPlan.filter((type) => type !== 'rest').length;
  /** Starts the week's plan afresh, so moved sessions do not add to the number. Done ones stay. */
  const switchBusy = async (on: boolean) => {
    const moved = openGymDays(data, monday);
    const before = data.settings;
    const saved = await saveSettings(setBusyWeek(before, monday, on));
    if (!saved || moved.length === 0) return;
    if (!(await change('gymDays', [], moved.map((day) => day.date)))) return;
    toast('Gym changes this week were reset.', {
      label: 'Undo',
      run: () => void saveSettings(setBusyWeek(latest().settings, monday, !on)).then(() => change('gymDays', moved)),
    });
  };
  const title = monday === thisWeek ? 'This week'
    : monday === addDays(thisWeek, 7) ? 'Next week'
      : monday === addDays(thisWeek, -7) ? 'Last week' : `Week of ${short(monday)}`;
  return (
    <main className="page week">
      <header className="between">
        <div>
          <h1>{title}</h1>
          <p className="lead">{short(monday)} to {short(days[6]!)}</p>
        </div>
        <nav className="arrows" aria-label="Change week">
          <a className="icon-button" href={`#/week/${addDays(monday, -7)}`} aria-label="Previous week"><Icon name="left" size={20} /></a>
          <a className="icon-button" href={`#/week/${addDays(monday, 7)}`} aria-label="Next week"><Icon name="right" size={20} /></a>
        </nav>
      </header>
      <dl className="totals">
        <div className="shift"><dt><Icon name="shift" size={18} /> Work</dt><dd>{Number((shiftMinutes(shifts) / 60).toFixed(2))} h</dd></div>
        <div className="gym">
          <dt><Icon name="gym" size={18} /> Gym</dt>
          <dd>{gym.done} of {gym.target}</dd>
          <dd className="pips" aria-hidden="true">
            {Array.from({ length: Math.max(gym.target, gym.done) }, (_, index) => <i key={index} className={index < gym.done ? 'on' : undefined} />)}
          </dd>
        </div>
      </dl>
      <div className="card week-card">
        <TrackHours />
        <ol className="week-days">
          {days.map((day) => <DayRow key={day} data={data} date={day} now={now} />)}
        </ol>
      </div>
      <a className="button quiet" href={`#/shifts/${monday}`}>
        <Icon name={shifts.length > 0 ? 'edit' : 'plus'} size={20} /> {shifts.length > 0 ? 'Edit shifts' : 'Add shifts'}
      </a>
      <div className="card padded">
        <Switch
          label="Busy week"
          hint={`Drops to ${busySessions} gym ${busySessions === 1 ? 'session' : 'sessions'}, this week only`}
          on={isBusyWeek(data.settings, monday)}
          onChange={(on) => void switchBusy(on)}
        />
      </div>
    </main>
  );
}
