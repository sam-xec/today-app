import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { clashNotes, findClashes } from '../../domain/clashes.ts';
import { fixedEventsOn } from '../../domain/events.ts';
import { copyLastWeek, shiftMinutes, shiftsInWeek } from '../../domain/shifts.ts';
import { addDays, formatDate, mondayOf, toWallClock, weekDates } from '../../domain/time.ts';
import type { DateStr, Preset, Shift } from '../../domain/types.ts';
import { PresetSheet } from './PresetSheet.tsx';
import { ShiftSheet } from './ShiftSheet.tsx';
import { SubHead } from './SubHead.tsx';

const short = (date: DateStr) => formatDate(date, { day: 'numeric', month: 'short' });

/** Pick a day, tap a preset, and it moves on to the next day. A week takes about seven taps. */
export function ShiftsScreen() {
  const { data, change } = useData();
  const toast = useToast();
  const today = toWallClock(useNow()).date;
  const [monday, setMonday] = useState(() => mondayOf(today));
  const [dayIndex, setDayIndex] = useState(0);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [showPresets, setShowPresets] = useState(false);

  const days = weekDates(monday);
  const selected = days[dayIndex]!;
  const week = shiftsInWeek(data.shifts, monday);
  const hours = shiftMinutes(week) / 60;
  const thisWeek = mondayOf(today);
  const weekName = monday === thisWeek ? 'This week' : monday === addDays(thisWeek, 7) ? 'Next week' : 'Week of';

  const goTo = (date: DateStr) => {
    setMonday(date);
    setDayIndex(0);
  };
  const setDay = async (preset: Preset | null) => {
    const old = week.filter((shift) => shift.date === selected).map((shift) => shift.id);
    const added = preset
      ? [{ id: crypto.randomUUID(), date: selected, start: preset.start, end: preset.end, presetId: preset.id, note: '' }]
      : [];
    setDayIndex(Math.min(6, dayIndex + 1));
    await change('shifts', added, old);
  };
  const copyWeek = async () => {
    const copies = copyLastWeek(data.shifts, monday, () => crypto.randomUUID());
    if (copies.length === 0) return toast('There are no shifts in the week before.');
    await change('shifts', copies, week.map((shift) => shift.id));
    toast(`Copied ${copies.length} ${copies.length === 1 ? 'shift' : 'shifts'}.`, {
      label: 'Undo',
      run: () => void change('shifts', week, copies.map((shift) => shift.id)),
    });
  };
  const remove = async (shift: Shift) => {
    setEditing(null);
    await change('shifts', [], [shift.id]);
    toast('Shift deleted.', { label: 'Undo', run: () => void change('shifts', [shift]) });
  };

  return (
    <main className="page shifts">
      <SubHead title="Shifts" />
      <div className="week-nav">
        <button className="icon-button" onClick={() => goTo(addDays(monday, -7))} aria-label="Previous week"><Icon name="left" /></button>
        <p aria-live="polite"><strong>{weekName}</strong> {short(monday)} to {short(days[6]!)}</p>
        <button className="icon-button" onClick={() => goTo(addDays(monday, 7))} aria-label="Next week"><Icon name="right" /></button>
      </div>
      <ol className="shift-days">
        {days.map((date, index) => {
          const shifts = week.filter((shift) => shift.date === date);
          // A night shift can also run into the next morning's lectures.
          const notes = new Set(
            [date, addDays(date, 1)].flatMap((day) => {
              const events = fixedEventsOn(data, day);
              const clashes = findClashes(events, data.settings.travel);
              return events
                .filter((event) => shifts.some((shift) => event.key === `shift-${shift.id}`))
                .flatMap((event) => clashNotes(event, clashes).map((note) => note.text));
            }),
          );
          return (
            <li key={date} className={index === dayIndex ? 'selected' : undefined}>
              <button className="day-pick" aria-pressed={index === dayIndex} aria-label={formatDate(date)} onClick={() => setDayIndex(index)}>
                <strong>{formatDate(date, { weekday: 'short' })}</strong> {formatDate(date, { day: 'numeric' })}
                {shifts.length === 0 && <span>Off</span>}
              </button>
              {shifts.map((shift) => (
                <button key={shift.id} className="shift-pill" onClick={() => setEditing(shift)} aria-label={`Edit shift ${shift.start} to ${shift.end}, ${formatDate(date)}`}>
                  {shift.start} to {shift.end}
                </button>
              ))}
              {[...notes].map((note) => (
                <p key={note} className="clash overlap"><Icon name="warning" size={18} /> {note}</p>
              ))}
            </li>
          );
        })}
      </ol>
      <div className="between">
        <p>{hours === 0 ? 'No hours yet' : `${Number(hours.toFixed(2))} hours`}</p>
        <button className="button quiet" onClick={() => void copyWeek()}>Copy last week</button>
      </div>
      <section className="preset-bar" aria-label={`Shift for ${formatDate(selected)}`}>
        <div className="between">
          <h2>{formatDate(selected, { weekday: 'long' })}</h2>
          <button className="text-button" onClick={() => setShowPresets(true)}>Edit presets</button>
        </div>
        <div className="preset-buttons">
          {data.presets.toSorted((a, b) => a.start.localeCompare(b.start)).map((preset) => (
            <button key={preset.id} className="button" onClick={() => void setDay(preset)}>
              {preset.name}<small>{preset.start} to {preset.end}</small>
            </button>
          ))}
          <button
            className="button quiet"
            onClick={() => setEditing({ id: crypto.randomUUID(), date: selected, start: '12:00', end: '18:00', presetId: null, note: '' })}
          >
            Custom
          </button>
          <button className="button quiet" onClick={() => void setDay(null)}>Off</button>
        </div>
      </section>
      {editing && (
        <ShiftSheet
          key={editing.id}
          shift={editing}
          isNew={!data.shifts.some((shift) => shift.id === editing.id)}
          onClose={() => setEditing(null)}
          onDelete={() => void remove(editing)}
          onSave={(shift) => {
            setEditing(null);
            void change('shifts', [shift]);
          }}
        />
      )}
      {showPresets && <PresetSheet onClose={() => setShowPresets(false)} />}
    </main>
  );
}
