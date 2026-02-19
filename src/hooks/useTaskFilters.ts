import { useMemo, useCallback } from 'react';
import { useBoardContext } from '../context/BoardContext';
import type { TaskId, TaskPriority, OrderState } from '../types';

export type FilteredOrder = {
  todo: TaskId[];
  inProgress: TaskId[];
  done: TaskId[];
};

export type TaskFilterControls = {
  filteredOrder: FilteredOrder;
  setTextFilter: (text: string) => void;
  setPriorityFilter: (priority: TaskPriority | null) => void;
  isFiltering: boolean;
};

export function useTaskFilters(): TaskFilterControls {
  const { state, dispatch } = useBoardContext();
  const { tasks, order, filters } = state;

  const filteredOrder = useMemo<FilteredOrder>(() => {
    const { text, priority } = filters;
    const hasFilter = text.length > 0 || priority !== null;

    if (!hasFilter) {
      return {
        todo: order.todo as TaskId[],
        inProgress: order.inProgress as TaskId[],
        done: order.done as TaskId[],
      };
    }

    const lowerText = text.toLowerCase();

    const filterColumn = (ids: ReadonlyArray<TaskId>): TaskId[] =>
      ids.filter((id) => {
        const task = tasks[id];
        if (!task) return false;
        if (priority !== null && task.priority !== priority) return false;
        if (lowerText && !task.title.toLowerCase().includes(lowerText) && !task.description.toLowerCase().includes(lowerText)) return false;
        return true;
      });

    return {
      todo: filterColumn(order.todo),
      inProgress: filterColumn(order.inProgress),
      done: filterColumn(order.done),
    };
  }, [tasks, order, filters]);

  const setTextFilter = useCallback(
    (text: string) => dispatch({ type: 'SET_FILTER', payload: { text } }),
    [dispatch]
  );

  const setPriorityFilter = useCallback(
    (priority: TaskPriority | null) => dispatch({ type: 'SET_FILTER', payload: { priority } }),
    [dispatch]
  );

  const isFiltering = filters.text.length > 0 || filters.priority !== null;

  return { filteredOrder, setTextFilter, setPriorityFilter, isFiltering };
}

/**
 * Maps a drop index in the filtered view back to the correct index
 * in the master order list.
 */
export function mapFilteredIndexToMaster(
  filteredIds: ReadonlyArray<TaskId>,
  masterIds: ReadonlyArray<TaskId>,
  filteredDropIndex: number
): number {
  if (filteredIds.length === 0 || filteredDropIndex === 0) {
    return 0;
  }

  const clampedIndex = Math.min(filteredDropIndex, filteredIds.length);
  const anchorId = filteredIds[clampedIndex - 1];
  const masterIndex = masterIds.indexOf(anchorId);

  return masterIndex + 1;
}

export function getMasterColumnIds(
  order: OrderState,
  columnKey: keyof OrderState
): ReadonlyArray<TaskId> {
  return order[columnKey];
}
