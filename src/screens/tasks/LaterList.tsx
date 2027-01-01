import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Icon } from '../../components/Icon.tsx';
import { formatDate } from '../../domain/time.ts';
import type { DateStr, Task } from '../../domain/types.ts';

interface RowProps {
  task: Task;
  date: DateStr;
  onEdit: () => void;
  onToday: () => void;
}

function dueText(due: DateStr, today: DateStr): string {
  if (due === today) return 'Due today';
  return `${due < today ? 'Was due' : 'Due'} ${formatDate(due, { weekday: 'short', day: 'numeric', month: 'short' })}`;
}

function LaterRow({ task, date, onEdit, onToday }: RowProps) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: task.id });
  return (
    <li
      ref={setNodeRef}
      className={isDragging ? 'dragging' : undefined}
      style={{ transform: transform ? `translateY(${transform.y}px)` : undefined, transition }}
    >
      <button ref={setActivatorNodeRef} className="icon-button grip" {...attributes} {...listeners} aria-label={`Move ${task.title}`}>
        <Icon name="grip" size={20} />
      </button>
      <button className="row-main" onClick={onEdit}>
        <span>{task.title}{task.dueDate && <small>{dueText(task.dueDate, date)}</small>}</span>
      </button>
      <button className="button quiet small" onClick={onToday} aria-label={`Do ${task.title} today`}>
        <Icon name="up" size={18} /> Today
      </button>
    </li>
  );
}

interface Props {
  tasks: Task[];
  date: DateStr;
  onMove: (from: number, to: number) => void;
  onEdit: (task: Task) => void;
  onToday: (task: Task) => void;
}

/** Drag by the handle, or focus it and use Space and the arrow keys. */
export function LaterList({ tasks, date, onMove, onEdit, onToday }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const placeOf = (id: unknown) => tasks.findIndex((task) => task.id === id);
  const say = (id: unknown) => tasks[placeOf(id)]?.title ?? 'Task';
  const end = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(placeOf(active.id), placeOf(over.id));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{
        screenReaderInstructions: { draggable: 'Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel.' },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${say(active.id)}.`,
          onDragOver: ({ over }) => (over ? `Place ${placeOf(over.id) + 1} of ${tasks.length}.` : undefined),
          onDragEnd: ({ active, over }) => (over ? `${say(active.id)} dropped at place ${placeOf(over.id) + 1}.` : 'Dropped.'),
          onDragCancel: ({ active }) => `${say(active.id)} put back.`,
        },
      }}
    >
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <ul className="rows later">
          {tasks.map((task) => (
            <LaterRow key={task.id} task={task} date={date} onEdit={() => onEdit(task)} onToday={() => onToday(task)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
