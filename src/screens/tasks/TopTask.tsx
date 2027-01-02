import { Icon } from '../../components/Icon.tsx';
import { useData } from '../../db/dataContext.ts';
import { dueText, toggleDone } from '../../domain/tasks.ts';
import type { DateStr, Task } from '../../domain/types.ts';

/** One of the Top 3. Tap it to tick it off, or the dots to change it. */
export function TopTask({ task, date, onEdit }: { task: Task; date: DateStr; onEdit: () => void }) {
  const { change } = useData();
  const done = task.status === 'done';
  return (
    <li className={done ? 'task done' : 'task'}>
      <label>
        <input type="checkbox" checked={done} onChange={() => void change('tasks', [toggleDone(task, Date.now())])} />
        <span className="tick"><Icon name="check" size={18} /></span>
        <span>
          <span className="task-title">{task.title}</span>
          {task.dueDate && !done && <small>{dueText(task.dueDate, date)}</small>}
        </span>
      </label>
      <button className="icon-button" onClick={onEdit} aria-label={`Edit ${task.title}`}><Icon name="more" /></button>
    </li>
  );
}
