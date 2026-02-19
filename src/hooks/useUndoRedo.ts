import { useCallback, useMemo } from 'react';
import { useBoardContext } from '../context/BoardContext';

export type UndoRedoControls = {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  futureCount: number;
};

export function useUndoRedo(): UndoRedoControls {
  const { state, dispatch } = useBoardContext();

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, [dispatch]);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, [dispatch]);

  return useMemo(
    () => ({
      undo,
      redo,
      canUndo: state.history.length > 0,
      canRedo: state.future.length > 0,
      historyCount: state.history.length,
      futureCount: state.future.length,
    }),
    [undo, redo, state.history.length, state.future.length]
  );
}
