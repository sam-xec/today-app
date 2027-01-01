import type { DateStr, Task } from './types.ts';

export const TOP_LIMIT = 3;

/** Today's three slots. Finished tasks keep their slot until the day ends. */
export function topTasks(tasks: Task[], date: DateStr): Task[] {
  return tasks
    .filter((task) => task.day === date && (task.status === 'today' || task.status === 'done'))
    .sort((a, b) => a.order - b.order);
}

/** The Later list, plus anything left unfinished from an earlier day so it is never lost. */
export function laterTasks(tasks: Task[], date: DateStr): Task[] {
  return tasks
    .filter((task) => task.status === 'later' || (task.status === 'today' && task.day! < date))
    .sort((a, b) => a.order - b.order);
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
