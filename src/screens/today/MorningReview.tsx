import { useToast } from '../../components/toastContext.ts';
import { useData } from '../../db/dataContext.ts';
import { moveToLater, placeToday } from '../../domain/tasks.ts';
import type { DateStr, Task } from '../../domain/types.ts';

interface Props {
  leftovers: Task[];
  tasks: Task[];
  date: DateStr;
}

/** Unfinished tasks from an earlier day, each with three choices. */
export function MorningReview({ leftovers, tasks, date }: Props) {
  const { change } = useData();
  const toast = useToast();
  if (leftovers.length === 0) return null;

  const decide = async (task: Task, next: Task, message: string) => {
    if (!(await change('tasks', [next]))) return;
    toast(message, { label: 'Undo', run: () => void change('tasks', [task]) });
  };
  const keep = (task: Task) => {
    const next = placeToday(tasks, task, date);
    void decide(task, next, next.status === 'today' ? 'Kept for today.' : 'Your Top 3 is full, so it went to Later.');
  };

  return (
    <section className="review" aria-labelledby="review-title">
      <h2 id="review-title">Carry over?</h2>
      <ul className="card padded">
        {leftovers.map((task) => (
          <li key={task.id}>
            <p>{task.title}</p>
            <div role="group" aria-label={task.title}>
              <button className="button small" onClick={() => keep(task)}>Keep</button>
              <button className="button quiet small" onClick={() => void decide(task, moveToLater(tasks, task), 'Moved to Later.')}>Later</button>
              <button className="button quiet small" onClick={() => void decide(task, { ...task, status: 'dropped' }, 'Dropped.')}>Drop</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
