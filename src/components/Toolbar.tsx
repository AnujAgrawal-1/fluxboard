import { memo } from 'react';

type ToolbarProps = {
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  futureCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onAddTask: () => void;
  onSeedTasks: () => void;
  totalTasks: number;
};

export const Toolbar = memo(function Toolbar({
  canUndo,
  canRedo,
  historyCount,
  futureCount,
  onUndo,
  onRedo,
  onAddTask,
  onSeedTasks,
  totalTasks,
}: ToolbarProps) {
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <h1 className="app-title">FluxBoard</h1>
        <span className="task-count">{totalTasks} tasks</span>
      </div>
      <div className="toolbar-right">
        <button className="btn btn-secondary btn-seed" onClick={onSeedTasks} title="Add 1000 tasks for stress testing">
          Seed 1K
        </button>
        <div className="undo-redo-group">
          <button
            className="btn btn-icon-text"
            onClick={onUndo}
            disabled={!canUndo}
            title={`Undo (${historyCount} steps)`}
            aria-label="Undo"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span className="btn-label">Undo</span>
          </button>
          <button
            className="btn btn-icon-text"
            onClick={onRedo}
            disabled={!canRedo}
            title={`Redo (${futureCount} steps)`}
            aria-label="Redo"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" />
            </svg>
            <span className="btn-label">Redo</span>
          </button>
        </div>
        <button className="btn btn-primary" onClick={onAddTask}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Add Task</span>
        </button>
      </div>
    </div>
  );
});
