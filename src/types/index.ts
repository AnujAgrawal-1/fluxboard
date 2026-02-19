export type TaskId = string;

export type TaskStatus = 'todo' | 'in-progress' | 'done';

export type TaskPriority = 1 | 2 | 3;

export type Task = {
  readonly id: TaskId;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly createdAt: number;
  readonly updatedAt: number;
};

export type OrderState = {
  readonly todo: ReadonlyArray<TaskId>;
  readonly inProgress: ReadonlyArray<TaskId>;
  readonly done: ReadonlyArray<TaskId>;
};

export type FilterState = {
  readonly text: string;
  readonly priority: TaskPriority | null;
};

export type BoardSnapshot = {
  readonly tasks: Readonly<Record<TaskId, Task>>;
  readonly order: OrderState;
  readonly filters: FilterState;
};

export type BoardState = BoardSnapshot & {
  readonly history: ReadonlyArray<BoardSnapshot>;
  readonly future: ReadonlyArray<BoardSnapshot>;
};

export type BoardAction =
  | { type: 'ADD_TASK'; payload: Pick<Task, 'title' | 'description' | 'priority'> }
  | { type: 'UPDATE_TASK'; payload: { id: TaskId } & Partial<Pick<Task, 'title' | 'description' | 'priority'>> }
  | { type: 'DELETE_TASK'; payload: { id: TaskId } }
  | {
      type: 'MOVE_TASK';
      payload: {
        taskId: TaskId;
        fromColumn: TaskStatus;
        toColumn: TaskStatus;
        fromIndex: number;
        toIndex: number;
      };
    }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SET_FILTER'; payload: Partial<FilterState> }
  | { type: 'HYDRATE'; payload: BoardState }
  | { type: 'SEED_TASKS'; payload: { count: number } };

export const STATUS_COLUMN_MAP: Record<TaskStatus, keyof OrderState> = {
  'todo': 'todo',
  'in-progress': 'inProgress',
  'done': 'done',
};

export const COLUMN_STATUS_MAP: Record<keyof OrderState, TaskStatus> = {
  todo: 'todo',
  inProgress: 'in-progress',
  done: 'done',
};

export const COLUMN_TITLES: Record<keyof OrderState, string> = {
  todo: 'To Do',
  inProgress: 'In Progress',
  done: 'Done',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

export const MAX_HISTORY_DEPTH = 15;
