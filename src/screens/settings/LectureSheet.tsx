import { useState } from 'react';
import { Choice, Field } from '../../components/fields.tsx';
import { Icon } from '../../components/Icon.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { classDates, isSemester, LECTURE_NAMES } from '../../domain/lectures.ts';
import { formatDate, isDate, isTime, mondayOf, moveEnd } from '../../domain/time.ts';
import type { DateStr, Lecture, LectureType, Weekday } from '../../domain/types.ts';
import { WEEKDAYS } from './weekdays.ts';

const TYPES = (Object.keys(LECTURE_NAMES) as LectureType[]).map((value) => ({ value, label: LECTURE_NAMES[value] }));
const DAYS = WEEKDAYS.map(({ value, name }) => ({ value: String(value), label: name.slice(0, 2), name }));
const short = (date: DateStr) => formatDate(date, { day: 'numeric', month: 'short' });

interface Props {
  lecture: Lecture;
  isNew: boolean;
  /** Opens the semester dates straight away. They only need setting on the first class. */
  askDates?: boolean;
  onSave: (lecture: Lecture) => void;
  onDelete: () => void;
  onClose: () => void;
}

function problemWithClass(lecture: Lecture): string | null {
  if (!lecture.module.trim()) return 'Add a module name.';
  if (!isTime(lecture.start) || !isTime(lecture.end)) return 'Add a start and end time.';
  if (lecture.end <= lecture.start) return 'The end time needs to be after the start.';
  return null;
}

function problemWithDates({ firstDate, lastDate }: Lecture): string | null {
  if (!isDate(firstDate) || !isDate(lastDate)) return 'Add the semester dates.';
  if (lastDate < firstDate) return 'The semester needs to end after it starts.';
  if (!isSemester(firstDate, lastDate)) return 'A semester can be up to a year. Check the dates.';
  return null;
}

export function LectureSheet({ lecture, isNew, askDates = false, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState(lecture);
  /** For a new class, the end follows the start until the end is set. */
  const [endIsSet, setEndIsSet] = useState(!isNew);
  const [showDates, setShowDates] = useState(askDates);
  const [problem, setProblem] = useState<string | null>(null);
  const edit = (values: Partial<Lecture>) => setDraft({ ...draft, ...values });
  const datesAreFine = !problemWithDates(draft);
  const dates = datesAreFine
    ? classDates(draft).filter((date) => !draft.skippedWeeks.includes(mondayOf(date))).slice(0, 60)
    : [];

  return (
    <Sheet title={isNew ? 'Add a class' : 'Edit class'} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = problemWithClass(draft) ?? problemWithDates(draft);
          setProblem(found);
          if (!datesAreFine) setShowDates(true);
          if (!found) onSave({ ...draft, module: draft.module.trim(), room: draft.room.trim() });
        }}
      >
        <Field label="Module" maxLength={80} value={draft.module} onChange={(event) => edit({ module: event.target.value })} />
        <Choice label="Type" options={TYPES} value={draft.type} onChange={(type) => edit({ type })} />
        <Choice label="Day" options={DAYS} value={String(draft.weekday)} onChange={(day) => edit({ weekday: Number(day) as Weekday })} />
        <div className="pair">
          <Field
            label="Starts"
            type="time"
            value={draft.start}
            onChange={(event) => {
              const start = event.target.value;
              edit(endIsSet ? { start } : { start, end: moveEnd(draft.start, draft.end, start) });
            }}
          />
          <Field
            label="Ends"
            type="time"
            value={draft.end}
            onChange={(event) => {
              setEndIsSet(true);
              edit({ end: event.target.value });
            }}
          />
        </div>
        <Field label="Room (optional)" maxLength={40} value={draft.room} onChange={(event) => edit({ room: event.target.value })} />
        <details className="fold" open={showDates} onToggle={(event) => setShowDates(event.currentTarget.open)}>
          <summary>
            <span>Semester{datesAreFine && <small>{short(draft.firstDate)} to {short(draft.lastDate)}</small>}</span>
            <Icon name="right" size={20} />
          </summary>
          <div className="pair">
            <Field label="Semester starts" type="date" value={draft.firstDate} onChange={(event) => edit({ firstDate: event.target.value })} />
            <Field label="Semester ends" type="date" value={draft.lastDate} onChange={(event) => edit({ lastDate: event.target.value })} />
          </div>
        </details>
        {!isNew && (
          <details className="fold">
            <summary>
              <span>Cancel a single class{draft.cancelledDates.length > 0 && <small>{draft.cancelledDates.length} cancelled</small>}</span>
              <Icon name="right" size={20} />
            </summary>
            <ul className="check-list">
              {dates.map((date) => (
                <li key={date}>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.cancelledDates.includes(date)}
                      onChange={(event) =>
                        edit({
                          cancelledDates: event.target.checked
                            ? [...draft.cancelledDates, date].sort()
                            : draft.cancelledDates.filter((other) => other !== date),
                        })
                      }
                    />
                    {formatDate(date)} is cancelled
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )}
        {problem && <p className="problem" role="alert">{problem}</p>}
        <div className="form-actions">
          {!isNew && <button type="button" className="button danger" onClick={onDelete}>Delete</button>}
          <button className="button">Save</button>
        </div>
      </form>
    </Sheet>
  );
}
