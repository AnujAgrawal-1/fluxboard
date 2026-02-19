import { useCallback } from 'react';
import { useBoardContext } from '../context/BoardContext';
import type { TaskId, TaskPriority, TaskStatus } from '../types';

export type TaskOperations = {
  addTask: (title: string, description: string, priority: TaskPriority) => void;
  updateTask: (id: TaskId, updates: { title?: string; description?: string; priority?: TaskPriority }) => void;
  deleteTask: (id: TaskId) => void;
  moveTask: (
    taskId: TaskId,
    fromColumn: TaskStatus,
    toColumn: TaskStatus,
    fromIndex: number,
    toIndex: number
  ) => void;
  seedTasks: (count: number) => void;
};

export function useTaskOperations(): TaskOperations {
  const { dispatch } = useBoardContext();

  const addTask = useCallback(
    (title: string, description: string, priority: TaskPriority) => {
      dispatch({ type: 'ADD_TASK', payload: { title, description, priority } });
    },
    [dispatch]
  );

  const updateTask = useCallback(
    (id: TaskId, updates: { title?: string; description?: string; priority?: TaskPriority }) => {
      dispatch({ type: 'UPDATE_TASK', payload: { id, ...updates } });
    },
    [dispatch]
  );

  const deleteTask = useCallback(
    (id: TaskId) => {
      dispatch({ type: 'DELETE_TASK', payload: { id } });
    },
    [dispatch]
  );

  const moveTask = useCallback(
    (
      taskId: TaskId,
      fromColumn: TaskStatus,
      toColumn: TaskStatus,
      fromIndex: number,
      toIndex: number
    ) => {
      dispatch({
        type: 'MOVE_TASK',
        payload: { taskId, fromColumn, toColumn, fromIndex, toIndex },
      });
    },
    [dispatch]
  );

  const seedTasks = useCallback(
    (count: number) => {
      dispatch({ type: 'SEED_TASKS', payload: { count } });
    },
    [dispatch]
  );

  return { addTask, updateTask, deleteTask, moveTask, seedTasks };
}
