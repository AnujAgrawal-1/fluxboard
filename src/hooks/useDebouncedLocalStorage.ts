import { useEffect, useRef } from 'react';
import type { BoardState } from '../types';
import { useBoardContext } from '../context/BoardContext';

const STORAGE_KEY = 'fluxboard-state';
const DEBOUNCE_MS = 800;

function serializeState(state: BoardState): string {
  const { filters: _filters, history: _h, future: _f, ...core } = state;
  return JSON.stringify(core);
}

function isValidTask(t: unknown): boolean {
  if (!t || typeof t !== 'object') return false;
  const o = t as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.title === 'string' &&
    typeof o.status === 'string' &&
    typeof o.priority === 'number' &&
    typeof o.createdAt === 'number' &&
    typeof o.updatedAt === 'number'
  );
}

export function loadStateFromStorage(): BoardState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid shape');
    if (!parsed.tasks || typeof parsed.tasks !== 'object') throw new Error('Invalid tasks');
    if (
      !parsed.order ||
      !Array.isArray(parsed.order.todo) ||
      !Array.isArray(parsed.order.inProgress) ||
      !Array.isArray(parsed.order.done)
    ) {
      throw new Error('Invalid order');
    }

    const validTaskIds = new Set<string>();
    for (const [id, task] of Object.entries(parsed.tasks)) {
      if (isValidTask(task)) {
        validTaskIds.add(id);
      } else {
        delete parsed.tasks[id];
      }
    }

    for (const key of ['todo', 'inProgress', 'done'] as const) {
      parsed.order[key] = parsed.order[key].filter(
        (id: unknown) => typeof id === 'string' && validTaskIds.has(id)
      );
    }

    return {
      tasks: parsed.tasks,
      order: parsed.order,
      filters: { text: '', priority: null },
      history: [],
      future: [],
    };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function writeToDisk(state: BoardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(STORAGE_KEY, serializeState(state));
    } catch {
      console.warn('FluxBoard: localStorage write failed');
    }
  }
}

export function useDebouncedLocalStorage(): void {
  const { state } = useBoardContext();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<BoardState | null>(null);
  const isFirstRender = useRef(true);

  const { tasks, order } = state;

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    pendingRef.current = state;

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      if (pendingRef.current) {
        writeToDisk(pendingRef.current);
        pendingRef.current = null;
      }
      timerRef.current = null;
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
    // Only persist when task data or ordering changes, not on filter changes
  }, [tasks, order]);

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        writeToDisk(pendingRef.current);
      }
    };
  }, []);
}
