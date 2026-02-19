import {
  createContext,
  useContext,
  useReducer,
  useRef,
  useEffect,
  type ReactNode,
  type Dispatch,
} from 'react';
import type { BoardState, BoardAction } from '../types';
import { boardReducer, initialState } from '../reducer/boardReducer';

type BoardContextValue = {
  state: BoardState;
  dispatch: Dispatch<BoardAction>;
  stateRef: React.RefObject<BoardState>;
};

const BoardContext = createContext<BoardContextValue | null>(null);

export function BoardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(boardReducer, initialState);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  return (
    <BoardContext.Provider value={{ state, dispatch, stateRef }}>
      {children}
    </BoardContext.Provider>
  );
}

export function useBoardContext(): BoardContextValue {
  const ctx = useContext(BoardContext);
  if (!ctx) {
    throw new Error('useBoardContext must be used within a BoardProvider');
  }
  return ctx;
}
