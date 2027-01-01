import { addDays, daysBetween, mondayOf, weekdayOf } from './time.ts';
import type { DateStr, Lecture, LectureType } from './types.ts';

export const LECTURE_NAMES: Record<LectureType, string> = {
  lecture: 'Lecture',
  lab: 'Lab',
  tutorial: 'Tutorial',
};

/** A start and end in order, at most a year apart. Stops a mistyped year making thousands of weeks. */
export function isSemester(firstDate: DateStr, lastDate: DateStr): boolean {
  const days = daysBetween(firstDate, lastDate);
  return days >= 0 && days <= 366;
}

/** True if this weekly class is timetabled for the date, even if it was cancelled. */
function isTimetabled(lecture: Lecture, date: DateStr): boolean {
  return lecture.weekday === weekdayOf(date) && date >= lecture.firstDate && date <= lecture.lastDate;
}

export function happensOn(lecture: Lecture, date: DateStr): boolean {
  return (
    isTimetabled(lecture, date) &&
    !lecture.skippedWeeks.includes(mondayOf(date)) &&
    !lecture.cancelledDates.includes(date)
  );
}

export function lecturesOn(lectures: Lecture[], date: DateStr): Lecture[] {
  return lectures.filter((lecture) => happensOn(lecture, date));
}

/** Every date this class is timetabled for, including cancelled ones. */
export function classDates(lecture: Lecture): DateStr[] {
  const dates: DateStr[] = [];
  const shift = (lecture.weekday - weekdayOf(lecture.firstDate) + 7) % 7;
  for (let date = addDays(lecture.firstDate, shift); date <= lecture.lastDate; date = addDays(date, 7)) {
    dates.push(date);
  }
  return dates;
}

/** The Mondays of every week covered by the timetable. */
export function semesterWeeks(lectures: Lecture[]): DateStr[] {
  if (lectures.length === 0) return [];
  const first = lectures.map((lecture) => lecture.firstDate).sort()[0]!;
  const last = lectures.map((lecture) => lecture.lastDate).sort().at(-1)!;
  const weeks: DateStr[] = [];
  for (let monday = mondayOf(first); monday <= last; monday = addDays(monday, 7)) weeks.push(monday);
  return weeks;
}

/** Weeks that every class skips, such as a reading week. New classes start with these. */
export function sharedSkippedWeeks(lectures: Lecture[]): DateStr[] {
  const [first, ...rest] = lectures;
  if (!first) return [];
  return first.skippedWeeks.filter((week) => rest.every((other) => other.skippedWeeks.includes(week)));
}

export function setWeekSkipped(lectures: Lecture[], monday: DateStr, skipped: boolean): Lecture[] {
  return lectures.map((lecture) => {
    const others = lecture.skippedWeeks.filter((week) => week !== monday);
    return { ...lecture, skippedWeeks: skipped ? [...others, monday].sort() : others };
  });
}
