import type {
  BoardState,
  BoardAction,
  BoardSnapshot,
  Task,
  TaskStatus,
  OrderState,
} from '../types';
import { STATUS_COLUMN_MAP, MAX_HISTORY_DEPTH } from '../types';
import { deepClone } from '../utils/deepClone';
import { deepFreeze } from '../utils/deepFreeze';
import { generateId } from '../utils/id';

export const initialState: BoardState = {
  tasks: {},
  order: {
    todo: [],
    inProgress: [],
    done: [],
  },
  filters: {
    text: '',
    priority: null,
  },
  history: [],
  future: [],
};

function takeSnapshot(state: BoardState): BoardSnapshot {
  return deepClone({
    tasks: state.tasks,
    order: state.order,
    filters: state.filters,
  });
}

function pushHistory(state: BoardState): Pick<BoardState, 'history' | 'future'> {
  const snapshot = takeSnapshot(state);
  const history = [snapshot, ...state.history].slice(0, MAX_HISTORY_DEPTH);
  return { history, future: [] };
}

function removeFromOrder(order: OrderState, taskId: string): OrderState {
  return {
    todo: order.todo.filter((id) => id !== taskId),
    inProgress: order.inProgress.filter((id) => id !== taskId),
    done: order.done.filter((id) => id !== taskId),
  };
}

function statusToColumn(status: TaskStatus): keyof OrderState {
  return STATUS_COLUMN_MAP[status];
}

function handleAddTask(
  state: BoardState,
  action: Extract<BoardAction, { type: 'ADD_TASK' }>
): BoardState {
  const { title, description, priority } = action.payload;
  const now = Date.now();
  const id = generateId();

  const newTask: Task = {
    id,
    title,
    description,
    status: 'todo',
    priority,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ...state,
    ...pushHistory(state),
    tasks: { ...state.tasks, [id]: newTask },
    order: {
      ...state.order,
      todo: [...state.order.todo, id],
    },
  };
}

function handleUpdateTask(
  state: BoardState,
  action: Extract<BoardAction, { type: 'UPDATE_TASK' }>
): BoardState {
  const { id, ...updates } = action.payload;
  const existing = state.tasks[id];
  if (!existing) return state;

  const updatedTask: Task = {
    ...existing,
    ...updates,
    updatedAt: Date.now(),
  };

  return {
    ...state,
    ...pushHistory(state),
    tasks: { ...state.tasks, [id]: updatedTask },
  };
}

function handleDeleteTask(
  state: BoardState,
  action: Extract<BoardAction, { type: 'DELETE_TASK' }>
): BoardState {
  const { id } = action.payload;
  if (!state.tasks[id]) return state;

  const { [id]: _, ...remainingTasks } = state.tasks;

  return {
    ...state,
    ...pushHistory(state),
    tasks: remainingTasks,
    order: removeFromOrder(state.order, id),
  };
}

function handleMoveTask(
  state: BoardState,
  action: Extract<BoardAction, { type: 'MOVE_TASK' }>
): BoardState {
  const { taskId, fromColumn, toColumn, fromIndex, toIndex } = action.payload;
  const task = state.tasks[taskId];
  if (!task) return state;

  const fromKey = statusToColumn(fromColumn);
  const toKey = statusToColumn(toColumn);

  const newOrder = { ...state.order };

  if (fromKey === toKey) {
    const column = [...state.order[fromKey]];
    column.splice(fromIndex, 1);
    column.splice(toIndex, 0, taskId);
    newOrder[fromKey] = column;
  } else {
    const sourceCol = [...state.order[fromKey]];
    sourceCol.splice(fromIndex, 1);
    newOrder[fromKey] = sourceCol;

    const destCol = [...state.order[toKey]];
    destCol.splice(toIndex, 0, taskId);
    newOrder[toKey] = destCol;
  }

  const newStatus = toColumn;
  const updatedTask: Task = {
    ...task,
    status: newStatus,
    updatedAt: Date.now(),
  };

  return {
    ...state,
    ...pushHistory(state),
    tasks: { ...state.tasks, [taskId]: updatedTask },
    order: newOrder,
  };
}

function handleUndo(state: BoardState): BoardState {
  if (state.history.length === 0) return state;

  const [previous, ...remainingHistory] = state.history;
  const currentSnapshot = takeSnapshot(state);

  return {
    ...previous,
    history: remainingHistory,
    future: [currentSnapshot, ...state.future].slice(0, MAX_HISTORY_DEPTH),
  };
}

function handleRedo(state: BoardState): BoardState {
  if (state.future.length === 0) return state;

  const [next, ...remainingFuture] = state.future;
  const currentSnapshot = takeSnapshot(state);

  return {
    ...next,
    history: [currentSnapshot, ...state.history].slice(0, MAX_HISTORY_DEPTH),
    future: remainingFuture,
  };
}

function handleSetFilter(
  state: BoardState,
  action: Extract<BoardAction, { type: 'SET_FILTER' }>
): BoardState {
  return {
    ...state,
    filters: { ...state.filters, ...action.payload },
  };
}

function handleHydrate(
  _state: BoardState,
  action: Extract<BoardAction, { type: 'HYDRATE' }>
): BoardState {
  return action.payload;
}

function handleSeedTasks(
  state: BoardState,
  action: Extract<BoardAction, { type: 'SEED_TASKS' }>
): BoardState {
  const { count } = action.payload;
  const statuses: TaskStatus[] = ['todo', 'in-progress', 'done'];
  const priorities: Array<1 | 2 | 3> = [1, 2, 3];
  const now = Date.now();

  const tasks = { ...state.tasks };
  const todoBatch: string[] = [];
  const inProgressBatch: string[] = [];
  const doneBatch: string[] = [];

  for (let i = 0; i < count; i++) {
    const id = generateId();
    const status = statuses[i % 3];
    const priority = priorities[i % 3];
    const task: Task = {
      id,
      title: `Task #${i + 1}`,
      description: `Auto-generated task number ${i + 1} for performance testing.`,
      status,
      priority,
      createdAt: now - i * 1000,
      updatedAt: now - i * 500,
    };
    tasks[id] = task;

    const col = statusToColumn(status);
    if (col === 'todo') todoBatch.push(id);
    else if (col === 'inProgress') inProgressBatch.push(id);
    else doneBatch.push(id);
  }

  return {
    ...state,
    ...pushHistory(state),
    tasks,
    order: {
      todo: [...state.order.todo, ...todoBatch],
      inProgress: [...state.order.inProgress, ...inProgressBatch],
      done: [...state.order.done, ...doneBatch],
    },
  };
}

export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  let nextState: BoardState;

  switch (action.type) {
    case 'ADD_TASK':
      nextState = handleAddTask(state, action);
      break;
    case 'UPDATE_TASK':
      nextState = handleUpdateTask(state, action);
      break;
    case 'DELETE_TASK':
      nextState = handleDeleteTask(state, action);
      break;
    case 'MOVE_TASK':
      nextState = handleMoveTask(state, action);
      break;
    case 'UNDO':
      nextState = handleUndo(state);
      break;
    case 'REDO':
      nextState = handleRedo(state);
      break;
    case 'SET_FILTER':
      nextState = handleSetFilter(state, action);
      break;
    case 'HYDRATE':
      nextState = handleHydrate(state, action);
      break;
    case 'SEED_TASKS':
      nextState = handleSeedTasks(state, action);
      break;
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }

  return deepFreeze(nextState) as BoardState;
}
