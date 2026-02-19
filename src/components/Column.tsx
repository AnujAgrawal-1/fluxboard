import { memo, useCallback, useRef, useState } from 'react';
import type { TaskId, TaskStatus, Task, OrderState } from '../types';
import { COLUMN_TITLES } from '../types';
import { TaskCard } from './TaskCard';
import { VirtualList } from './VirtualList';

const CARD_HEIGHT = 140;
const VIRTUALIZATION_THRESHOLD = 50;

type ColumnProps = {
  columnKey: keyof OrderState;
  status: TaskStatus;
  filteredIds: TaskId[];
  tasks: Readonly<Record<TaskId, Task>>;
  onEdit: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDragStart: (e: React.DragEvent, taskId: string, column: TaskStatus, index: number) => void;
  onDragOver: (e: React.DragEvent, column: TaskStatus, index: number) => void;
  onDrop: (e: React.DragEvent, column: TaskStatus, dropIndex: number, filteredIds: ReadonlyArray<TaskId>) => void;
  onDragEnd: (e: React.DragEvent) => void;
  draggedTaskId: React.RefObject<TaskId | null>;
};

function columnComparator(prev: ColumnProps, next: ColumnProps): boolean {
  if (prev.filteredIds.length !== next.filteredIds.length) return false;
  for (let i = 0; i < prev.filteredIds.length; i++) {
    if (prev.filteredIds[i] !== next.filteredIds[i]) return false;
  }

  for (const id of next.filteredIds) {
    if (prev.tasks[id] !== next.tasks[id]) return false;
  }

  return (
    prev.columnKey === next.columnKey &&
    prev.status === next.status &&
    prev.onEdit === next.onEdit &&
    prev.onDelete === next.onDelete &&
    prev.onDragStart === next.onDragStart &&
    prev.onDragOver === next.onDragOver &&
    prev.onDrop === next.onDrop &&
    prev.onDragEnd === next.onDragEnd
  );
}

export const Column = memo(function Column({
  columnKey,
  status,
  filteredIds,
  tasks,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: ColumnProps) {
  const columnRef = useRef<HTMLDivElement>(null);
  const [dropIndicatorIndex, setDropIndicatorIndex] = useState<number | null>(null);

  const handleColumnDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      const rect = columnRef.current?.getBoundingClientRect();
      if (!rect) return;

      const y = e.clientY - rect.top + (columnRef.current?.scrollTop ?? 0);
      const idx = Math.min(Math.round(y / CARD_HEIGHT), filteredIds.length);
      setDropIndicatorIndex(idx);
      onDragOver(e, status, idx);
    },
    [status, filteredIds.length, onDragOver]
  );

  const handleColumnDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const y = e.clientY - (columnRef.current?.getBoundingClientRect().top ?? 0) + (columnRef.current?.scrollTop ?? 0);
      const idx = Math.min(Math.round(y / CARD_HEIGHT), filteredIds.length);
      onDrop(e, status, idx, filteredIds);
      setDropIndicatorIndex(null);
    },
    [status, filteredIds, onDrop]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    const rect = columnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const { clientX, clientY } = e;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      setDropIndicatorIndex(null);
    }
  }, []);

  const title = COLUMN_TITLES[columnKey];
  const count = filteredIds.length;
  const useVirtualization = count > VIRTUALIZATION_THRESHOLD;

  const renderCard = useCallback(
    (index: number, style: React.CSSProperties) => {
      const id = filteredIds[index];
      const task = tasks[id];
      if (!task) return null;
      return (
        <TaskCard
          key={id}
          task={task}
          index={index}
          column={status}
          style={style}
          onEdit={onEdit}
          onDelete={onDelete}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
        />
      );
    },
    [filteredIds, tasks, status, onEdit, onDelete, onDragStart, onDragOver, onDragEnd]
  );

  return (
    <div className="column">
      <div className="column-header">
        <h2 className="column-title">{title}</h2>
        <span className="column-count">{count}</span>
      </div>
      <div
        ref={columnRef}
        className={`column-body ${dropIndicatorIndex !== null ? 'drag-over' : ''}`}
        onDragOver={handleColumnDragOver}
        onDrop={handleColumnDrop}
        onDragLeave={handleDragLeave}
      >
        {dropIndicatorIndex !== null && (
          <div
            className="drop-indicator"
            style={{ top: dropIndicatorIndex * CARD_HEIGHT }}
          />
        )}
        {useVirtualization ? (
          <VirtualList
            itemCount={count}
            itemHeight={CARD_HEIGHT}
            containerHeight={600}
            overscan={5}
            className="column-scroll"
            renderItem={renderCard}
          />
        ) : (
          <div className="column-scroll">
            {filteredIds.map((id, index) => {
              const task = tasks[id];
              if (!task) return null;
              return (
                <TaskCard
                  key={id}
                  task={task}
                  index={index}
                  column={status}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onDragStart={onDragStart}
                  onDragOver={onDragOver}
                  onDragEnd={onDragEnd}
                />
              );
            })}
          </div>
        )}
        {count === 0 && (
          <div className="column-empty">
            <p>No tasks</p>
          </div>
        )}
      </div>
    </div>
  );
}, columnComparator);
