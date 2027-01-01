import { useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { useToast } from '../../components/toastContext.ts';
import { useNow } from '../../components/useNow.ts';
import { useData } from '../../db/dataContext.ts';
import { LECTURE_NAMES, semesterWeeks, setWeekSkipped, sharedSkippedWeeks } from '../../domain/lectures.ts';
import { addDays, formatDate, toWallClock, weekdayOf } from '../../domain/time.ts';
import type { Lecture, Weekday } from '../../domain/types.ts';
import { LectureSheet } from './LectureSheet.tsx';
import { SubHead } from './SubHead.tsx';
import { WEEKDAYS } from './weekdays.ts';

export function LecturesScreen() {
  const { data, change } = useData();
  const toast = useToast();
  const today = toWallClock(useNow()).date;
  const [editing, setEditing] = useState<Lecture | null>(null);
  const { lectures } = data;
  const skipped = sharedSkippedWeeks(lectures);

  /** New classes start with the same semester dates and weeks off as the others. */
  const startNew = (weekday: Weekday) => {
    const last = lectures.at(-1);
    setEditing({
      id: crypto.randomUUID(), module: '', type: 'lecture', room: '', weekday, start: '09:00', end: '10:00',
      firstDate: last?.firstDate ?? today,
      lastDate: last?.lastDate ?? addDays(today, 12 * 7),
      skippedWeeks: skipped,
      cancelledDates: [],
    });
  };
  const remove = async (lecture: Lecture) => {
    setEditing(null);
    if (!(await change('lectures', [], [lecture.id]))) return;
    toast('Class deleted.', { label: 'Undo', run: () => void change('lectures', [lecture]) });
  };

  return (
    <main className="page">
      <SubHead title="Lectures" />
      {lectures.length === 0 && (
        <p className="empty">Add each weekly class once and it repeats until the end of the semester.</p>
      )}
      {WEEKDAYS.map(({ value, name }) => {
        const classes = lectures
          .filter((lecture) => lecture.weekday === value)
          .sort((a, b) => a.start.localeCompare(b.start));
        return classes.length === 0 ? null : (
          <section key={value} className="group">
            <h2>{name}</h2>
            <ul className="rows">
              {classes.map((lecture) => (
                <li key={lecture.id}>
                  <button className="row-main" onClick={() => setEditing(lecture)}>
                    <span>
                      {lecture.module}
                      <small>{lecture.start} to {lecture.end}. {[LECTURE_NAMES[lecture.type], lecture.room].filter(Boolean).join(', ')}</small>
                    </span>
                    <Icon name="right" size={20} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <button className="button wide" onClick={() => startNew(editing?.weekday ?? (Math.min(5, weekdayOf(today)) as Weekday))}>
        <Icon name="plus" size={20} /> Add a class
      </button>
      {lectures.length > 0 && (
        <details className="group">
          <summary>Weeks off{skipped.length > 0 && ` (${skipped.length})`}</summary>
          <p className="hint">Tick weeks with no classes, such as a reading week.</p>
          <ul className="check-list">
            {semesterWeeks(lectures).map((week, index) => (
              <li key={week}>
                <label>
                  <input
                    type="checkbox"
                    checked={skipped.includes(week)}
                    onChange={(event) => void change('lectures', setWeekSkipped(lectures, week, event.target.checked))}
                  />
                  Week {index + 1}, from {formatDate(week, { day: 'numeric', month: 'long' })}
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}
      {editing && (
        <LectureSheet
          key={editing.id}
          lecture={editing}
          isNew={!lectures.some((lecture) => lecture.id === editing.id)}
          onClose={() => setEditing(null)}
          onDelete={() => void remove(lectures.find((lecture) => lecture.id === editing.id)!)}
          onSave={(lecture) => {
            setEditing(null);
            void change('lectures', [lecture]);
          }}
        />
      )}
    </main>
  );
}
