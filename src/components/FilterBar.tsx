import { memo, useCallback, useRef } from 'react';
import type { TaskPriority } from '../types';
import { PRIORITY_LABELS } from '../types';

type FilterBarProps = {
  text: string;
  priority: TaskPriority | null;
  onTextChange: (text: string) => void;
  onPriorityChange: (priority: TaskPriority | null) => void;
};

export const FilterBar = memo(function FilterBar({
  text,
  priority,
  onTextChange,
  onPriorityChange,
}: FilterBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => onTextChange(e.target.value),
    [onTextChange]
  );

  const handleClearText = useCallback(() => {
    onTextChange('');
    inputRef.current?.focus();
  }, [onTextChange]);

  const handlePriorityClick = useCallback(
    (p: TaskPriority) => {
      onPriorityChange(priority === p ? null : p);
    },
    [priority, onPriorityChange]
  );

  return (
    <div className="filter-bar">
      <div className="search-field">
        <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          className="search-input"
          placeholder="Search tasks..."
          value={text}
          onChange={handleTextChange}
          aria-label="Search tasks"
        />
        {text && (
          <button className="btn-icon search-clear" onClick={handleClearText} aria-label="Clear search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
      <div className="priority-filters">
        <span className="filter-label">Priority:</span>
        {([1, 2, 3] as TaskPriority[]).map((p) => (
          <button
            key={p}
            className={`filter-chip priority-${p} ${priority === p ? 'active' : ''}`}
            onClick={() => handlePriorityClick(p)}
            aria-pressed={priority === p}
          >
            {PRIORITY_LABELS[p]}
          </button>
        ))}
      </div>
    </div>
  );
});
