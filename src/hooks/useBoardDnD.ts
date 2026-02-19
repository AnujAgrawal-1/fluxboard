import { useRef, useCallback } from 'react';
import type { TaskId, TaskStatus } from '../types';
import { STATUS_COLUMN_MAP } from '../types';
import { useTaskOperations } from './useTaskOperations';
import { useBoardContext } from '../context/BoardContext';
import { mapFilteredIndexToMaster, getMasterColumnIds } from './useTaskFilters';

export type DragState = {
  taskId: TaskId;
  fromColumn: TaskStatus;
  fromIndex: number;
};

export type DnDHandlers = {
  handleDragStart: (e: React.DragEvent, taskId: TaskId, column: TaskStatus, index: number) => void;
  handleDragOver: (e: React.DragEvent, column: TaskStatus, index: number) => void;
  handleDrop: (e: React.DragEvent, column: TaskStatus, dropIndex: number, filteredIds: ReadonlyArray<TaskId>) => void;
  handleDragEnd: (e: React.DragEvent) => void;
  dropTarget: React.RefObject<{ column: TaskStatus; index: number } | null>;
  draggedTaskId: React.RefObject<TaskId | null>;
};

export function useBoardDnD(): DnDHandlers {
  const { moveTask } = useTaskOperations();
  const { stateRef } = useBoardContext();

  const dragState = useRef<DragState | null>(null);
  const dropTarget = useRef<{ column: TaskStatus; index: number } | null>(null);
  const draggedTaskId = useRef<TaskId | null>(null);

  const handleDragStart = useCallback(
    (e: React.DragEvent, taskId: TaskId, column: TaskStatus, index: number) => {
      dragState.current = { taskId, fromColumn: column, fromIndex: index };
      draggedTaskId.current = taskId;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', taskId);

      const target = e.currentTarget as HTMLElement;
      requestAnimationFrame(() => {
        target.style.opacity = '0.4';
      });
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, column: TaskStatus, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      dropTarget.current = { column, index };
    },
    []
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, toColumn: TaskStatus, filteredDropIndex: number, filteredIds: ReadonlyArray<TaskId>) => {
      e.preventDefault();
      const drag = dragState.current;
      if (!drag) return;

      const { taskId, fromColumn } = drag;
      const state = stateRef.current;

      const fromKey = STATUS_COLUMN_MAP[fromColumn];
      const toKey = STATUS_COLUMN_MAP[toColumn];
      const masterFromIds = getMasterColumnIds(state.order, fromKey);
      const masterToIds = getMasterColumnIds(state.order, toKey);

      const masterFromIndex = masterFromIds.indexOf(taskId);
      if (masterFromIndex === -1) return;

      let masterToIndex: number;

      if (fromColumn === toColumn) {
        const adjustedFilteredIds = filteredIds.filter((id) => id !== taskId);
        const tempMaster = masterToIds.filter((id) => id !== taskId);
        masterToIndex = mapFilteredIndexToMaster(
          adjustedFilteredIds,
          tempMaster,
          Math.min(filteredDropIndex, adjustedFilteredIds.length)
        );
      } else {
        masterToIndex = mapFilteredIndexToMaster(filteredIds, masterToIds, filteredDropIndex);
      }

      moveTask(taskId, fromColumn, toColumn, masterFromIndex, masterToIndex);

      dragState.current = null;
      draggedTaskId.current = null;
      dropTarget.current = null;
    },
    [moveTask, stateRef]
  );

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.style.opacity = '1';
    dragState.current = null;
    draggedTaskId.current = null;
    dropTarget.current = null;
  }, []);

  return {
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    dropTarget,
    draggedTaskId,
  };
}
