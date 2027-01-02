import { addDays, formatDate } from './time.ts';
import type { DateStr, Task } from './types.ts';

export const TOP_LIMIT = 3;

/** Today's three slots. Finished tasks keep their slot until the day ends. */
export function topTasks(tasks: Task[], date: DateStr): Task[] {
  return tasks
    .filter((task) => task.day === date && (task.status === 'today' || task.status === 'done'))
    .sort((a, b) => a.order - b.order);
}

/** Unfinished tasks from an earlier day's Top 3, waiting for keep, later or drop. */
export function leftoverTasks(tasks: Task[], date: DateStr): Task[] {
  return tasks
    .filter((task) => task.status === 'today' && task.day !== null && task.day < date)
    .sort((a, b) => a.order - b.order);
}

export function laterTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status === 'later').sort((a, b) => a.order - b.order);
}

/** Moves one task in a list. Returns only the tasks whose place changed. */
export function reorder(list: Task[], from: number, to: number): Task[] {
  const moved = [...list];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved
    .map((task, index) => ({ ...task, order: list[index]!.order }))
    .filter((task, index) => task.id !== list[index]!.id);
}

export function hasRoom(tasks: Task[], date: DateStr): boolean {
  return topTasks(tasks, date).length < TOP_LIMIT;
}

function nextOrder(tasks: Task[]): number {
  return tasks.reduce((highest, task) => Math.max(highest, task.order), -1) + 1;
}

/** Puts a task in the Top 3, or in Later if the Top 3 is full. */
export function placeToday(tasks: Task[], task: Task, date: DateStr): Task {
  const order = nextOrder(tasks);
  return hasRoom(tasks, date)
    ? { ...task, status: 'today', day: date, order }
    : { ...task, status: 'later', day: null, order };
}

export function moveToLater(tasks: Task[], task: Task): Task {
  return { ...task, status: 'later', day: null, completedAt: null, order: nextOrder(tasks) };
}

export function newTask(id: string, title: string): Task {
  return { id, title: title.trim(), dueDate: null, status: 'later', day: null, order: 0, completedAt: null };
}

export function toggleDone(task: Task, now: number): Task {
  return task.status === 'done'
    ? { ...task, status: 'today', completedAt: null }
    : { ...task, status: 'done', completedAt: now };
}

export function dueText(due: DateStr, today: DateStr): string {
  if (due === today) return 'Due today';
  if (due === addDays(today, 1)) return 'Due tomorrow';
  return `${due < today ? 'Was due' : 'Due'} ${formatDate(due, { weekday: 'short', day: 'numeric', month: 'short' })}`;
}
