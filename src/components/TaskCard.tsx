import { memo, useCallback } from 'react';
import type { Task, TaskStatus } from '../types';
import { PRIORITY_LABELS } from '../types';
import { useTimeTick } from '../context/TimeTickContext';
import { formatTimeAgo } from '../utils/timeFormat';

type TaskCardProps = {
  task: Task;
  index: number;
  column: TaskStatus;
  style?: React.CSSProperties;
  onEdit: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDragStart: (e: React.DragEvent, taskId: string, column: TaskStatus, index: number) => void;
  onDragOver: (e: React.DragEvent, column: TaskStatus, index: number) => void;
  onDragEnd: (e: React.DragEvent) => void;
};

const PRIORITY_CLASSES: Record<number, string> = {
  1: 'priority-low',
  2: 'priority-medium',
  3: 'priority-high',
};

/**
 * Isolated context consumer so the 10-second tick never forces the
 * entire TaskCard subtree to reconcile. React bypasses React.memo
 * for context-triggered re-renders, so keeping the consumer in a
 * leaf component is critical at scale (5 000+ cards).
 */
const TaskTimeDisplay = memo(function TaskTimeDisplay({
  updatedAt,
}: {
  updatedAt: number;
}) {
  const now = useTimeTick();
  return <span className="task-time">Modified {formatTimeAgo(updatedAt, now)}</span>;
});

function taskCardComparator(prev: TaskCardProps, next: TaskCardProps): boolean {
  return (
    prev.task === next.task &&
    prev.index === next.index &&
    prev.column === next.column &&
    prev.style?.top === next.style?.top &&
    prev.onEdit === next.onEdit &&
    prev.onDelete === next.onDelete &&
    prev.onDragStart === next.onDragStart &&
    prev.onDragOver === next.onDragOver &&
    prev.onDragEnd === next.onDragEnd
  );
}

export const TaskCard = memo(function TaskCard({
  task,
  index,
  column,
  style,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDragEnd,
}: TaskCardProps) {
  const handleDragStartLocal = useCallback(
    (e: React.DragEvent) => onDragStart(e, task.id, column, index),
    [onDragStart, task.id, column, index]
  );

  const handleDragOverLocal = useCallback(
    (e: React.DragEvent) => onDragOver(e, column, index),
    [onDragOver, column, index]
  );

  const handleEdit = useCallback(() => onEdit(task.id), [onEdit, task.id]);
  const handleDelete = useCallback(() => onDelete(task.id), [onDelete, task.id]);

  const priorityClass = PRIORITY_CLASSES[task.priority];

  return (
    <div
      className={`task-card ${priorityClass}`}
      style={style}
      draggable
      onDragStart={handleDragStartLocal}
      onDragOver={handleDragOverLocal}
      onDragEnd={onDragEnd}
    >
      <div className="task-card-header">
        <span className={`priority-badge ${priorityClass}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        <TaskTimeDisplay updatedAt={task.updatedAt} />
      </div>
      <h3 className="task-title">{task.title}</h3>
      {task.description && (
        <p className="task-description">{task.description}</p>
      )}
      <div className="task-card-actions">
        <button
          className="btn-icon"
          onClick={handleEdit}
          aria-label="Edit task"
          title="Edit"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button
          className="btn-icon btn-danger"
          onClick={handleDelete}
          aria-label="Delete task"
          title="Delete"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
    </div>
  );
}, taskCardComparator);
