import { Suspense, lazy, useState, useCallback, useEffect, useMemo } from 'react';
import { useBoardContext } from '../context/BoardContext';
import { useUndoRedo } from '../hooks/useUndoRedo';
import { useTaskOperations } from '../hooks/useTaskOperations';
import { useTaskFilters } from '../hooks/useTaskFilters';
import { useBoardDnD } from '../hooks/useBoardDnD';
import { useDebouncedLocalStorage } from '../hooks/useDebouncedLocalStorage';
import { loadStateFromStorage } from '../hooks/useDebouncedLocalStorage';
import { Column } from './Column';
import { Toolbar } from './Toolbar';
import { FilterBar } from './FilterBar';
import type { TaskPriority, OrderState } from '../types';
import { COLUMN_STATUS_MAP } from '../types';

const TaskModal = lazy(() => import('./TaskModal'));

const COLUMN_KEYS: Array<keyof OrderState> = ['todo', 'inProgress', 'done'];

export function Board() {
  const { state, dispatch } = useBoardContext();
  const { undo, redo, canUndo, canRedo, historyCount, futureCount } = useUndoRedo();
  const { addTask, updateTask, deleteTask, seedTasks } = useTaskOperations();
  const { filteredOrder, setTextFilter, setPriorityFilter } = useTaskFilters();
  const { handleDragStart, handleDragOver, handleDrop, handleDragEnd, draggedTaskId } = useBoardDnD();

  useDebouncedLocalStorage();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  useEffect(() => {
    const savedState = loadStateFromStorage();
    if (savedState) {
      dispatch({ type: 'HYDRATE', payload: savedState });
    }
  }, [dispatch]);

  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      const isMeta = e.metaKey || e.ctrlKey;
      if (isMeta && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (isMeta && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
      }
    };
    document.addEventListener('keydown', handleKeyboard);
    return () => document.removeEventListener('keydown', handleKeyboard);
  }, [undo, redo]);

  const handleAddTask = useCallback(() => {
    setEditingTaskId(null);
    setModalOpen(true);
  }, []);

  const handleEditTask = useCallback((taskId: string) => {
    setEditingTaskId(taskId);
    setModalOpen(true);
  }, []);

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      deleteTask(taskId);
    },
    [deleteTask]
  );

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingTaskId(null);
  }, []);

  const handleSaveModal = useCallback(
    (data: { title: string; description: string; priority: TaskPriority }) => {
      if (editingTaskId) {
        updateTask(editingTaskId, data);
      } else {
        addTask(data.title, data.description, data.priority);
      }
      setModalOpen(false);
      setEditingTaskId(null);
    },
    [editingTaskId, addTask, updateTask]
  );

  const handleSeedTasks = useCallback(() => {
    seedTasks(1000);
  }, [seedTasks]);

  const editingTask = useMemo(
    () => (editingTaskId ? state.tasks[editingTaskId] ?? null : null),
    [editingTaskId, state.tasks]
  );
  const totalTasks = useMemo(() => Object.keys(state.tasks).length, [state.tasks]);

  return (
    <div className="board-container">
      <Toolbar
        canUndo={canUndo}
        canRedo={canRedo}
        historyCount={historyCount}
        futureCount={futureCount}
        onUndo={undo}
        onRedo={redo}
        onAddTask={handleAddTask}
        onSeedTasks={handleSeedTasks}
        totalTasks={totalTasks}
      />
      <FilterBar
        text={state.filters.text}
        priority={state.filters.priority}
        onTextChange={setTextFilter}
        onPriorityChange={setPriorityFilter}
      />
      <div className="board">
        {COLUMN_KEYS.map((key) => (
          <Column
            key={key}
            columnKey={key}
            status={COLUMN_STATUS_MAP[key]}
            filteredIds={filteredOrder[key]}
            tasks={state.tasks}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
            draggedTaskId={draggedTaskId}
          />
        ))}
      </div>
      {modalOpen && (
        <Suspense fallback={<div className="modal-overlay"><div className="modal-loading">Loading...</div></div>}>
          <TaskModal
            task={editingTask}
            onSave={handleSaveModal}
            onClose={handleCloseModal}
          />
        </Suspense>
      )}
    </div>
  );
}
