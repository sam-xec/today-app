import { useState } from 'react';
import { Choice, Field } from '../../components/fields.tsx';
import { Sheet } from '../../components/Sheet.tsx';
import { classDates, isSemester, LECTURE_NAMES } from '../../domain/lectures.ts';
import { formatDate, isDate, isTime, mondayOf } from '../../domain/time.ts';
import type { Lecture, LectureType, Weekday } from '../../domain/types.ts';
import { WEEKDAYS } from './weekdays.ts';

const TYPES = (Object.keys(LECTURE_NAMES) as LectureType[]).map((value) => ({ value, label: LECTURE_NAMES[value] }));
const DAYS = WEEKDAYS.map(({ value, name }) => ({ value: String(value), label: name.slice(0, 2), name }));

interface Props {
  lecture: Lecture;
  isNew: boolean;
  onSave: (lecture: Lecture) => void;
  onDelete: () => void;
  onClose: () => void;
}

function problemWith(lecture: Lecture): string | null {
  if (!lecture.module.trim()) return 'Add a module name.';
  if (!isTime(lecture.start) || !isTime(lecture.end)) return 'Add a start and end time.';
  if (lecture.end <= lecture.start) return 'The end time needs to be after the start.';
  if (!isDate(lecture.firstDate) || !isDate(lecture.lastDate)) return 'Add the semester dates.';
  if (lecture.lastDate < lecture.firstDate) return 'The semester needs to end after it starts.';
  if (!isSemester(lecture.firstDate, lecture.lastDate)) return 'A semester can be up to a year. Check the dates.';
  return null;
}

export function LectureSheet({ lecture, isNew, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState(lecture);
  const [problem, setProblem] = useState<string | null>(null);
  const edit = (values: Partial<Lecture>) => setDraft({ ...draft, ...values });
  const datesValid = isDate(draft.firstDate) && isDate(draft.lastDate) && isSemester(draft.firstDate, draft.lastDate);
  const dates = datesValid
    ? classDates(draft).filter((date) => !draft.skippedWeeks.includes(mondayOf(date))).slice(0, 60)
    : [];

  return (
    <Sheet title={isNew ? 'Add a class' : 'Edit class'} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = problemWith(draft);
          setProblem(found);
          if (!found) onSave({ ...draft, module: draft.module.trim(), room: draft.room.trim() });
        }}
      >
        <Field label="Module" maxLength={80} value={draft.module} onChange={(event) => edit({ module: event.target.value })} />
        <Choice label="Type" options={TYPES} value={draft.type} onChange={(type) => edit({ type })} />
        <Choice label="Day" options={DAYS} value={String(draft.weekday)} onChange={(day) => edit({ weekday: Number(day) as Weekday })} />
        <div className="pair">
          <Field label="Starts" type="time" value={draft.start} onChange={(event) => edit({ start: event.target.value })} />
          <Field label="Ends" type="time" value={draft.end} onChange={(event) => edit({ end: event.target.value })} />
        </div>
        <Field label="Room (optional)" maxLength={40} value={draft.room} onChange={(event) => edit({ room: event.target.value })} />
        <div className="pair">
          <Field label="Semester starts" type="date" value={draft.firstDate} onChange={(event) => edit({ firstDate: event.target.value })} />
          <Field label="Semester ends" type="date" value={draft.lastDate} onChange={(event) => edit({ lastDate: event.target.value })} />
        </div>
        {!isNew && (
          <details>
            <summary>Cancel a single class</summary>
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
