import { StrictMode } from 'react';
import { BoardProvider } from './context/BoardContext';
import { TimeTickProvider } from './context/TimeTickContext';
import { Board } from './components/Board';
import './App.css';

export default function App() {
  return (
    <StrictMode>
      <BoardProvider>
        <TimeTickProvider>
          <Board />
        </TimeTickProvider>
      </BoardProvider>
    </StrictMode>
  );
}
