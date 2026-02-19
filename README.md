# FluxBoard

High-performance, offline-first task board built with React 19, TypeScript (strict), and Vite. Zero third-party state or UI libraries — state is managed entirely through `useReducer` + Context, persistence through `localStorage`, and drag-and-drop via the native HTML5 API.

## Getting Started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
npm run preview    # preview production build
```

## Architecture Overview

```
App (StrictMode)
└── BoardProvider          ← useReducer + Context
    └── TimeTickProvider   ← 10s global tick (avoids stale closures)
        └── Board          ← orchestrator, keyboard shortcuts
            ├── Toolbar
            ├── FilterBar
            ├── Column (×3) ← memo + custom comparator
            │   ├── TaskCard (×N) ← memo, no context consumption
            │   │   └── TaskTimeDisplay ← isolated context consumer
            │   └── VirtualList (when >50 items)
            └── TaskModal (React.lazy)
```

## Normalized Data Model

State is normalized into entity map + order arrays for O(1) lookups:

```
BoardState
├── tasks: Record<TaskId, Task>      ← entity storage
├── order: { todo[], inProgress[], done[] }  ← ID arrays only
├── filters: { text, priority }      ← transient, never persisted
├── history: BoardSnapshot[]         ← undo stack (max 15)
└── future: BoardSnapshot[]          ← redo stack (max 15)
```

This separation ensures that updating a single task's description does not trigger re-renders of other columns.

---

## Undo / Redo Implementation

### How It Works

```
┌────────────────────────────────────────────────────────┐
│                    State Timeline                       │
│                                                         │
│  history[]          current           future[]          │
│  ┌───┬───┬───┐                      ┌───┬───┐         │
│  │ S3│ S2│ S1│ ◄── UNDO ── [NOW] ── REDO ──► │ F1│ F2│ │
│  └───┴───┴───┘                      └───┴───┘         │
│                                                         │
│  Any mutation pushes current → history[0]               │
│  and clears future[] (divergent timeline)               │
└────────────────────────────────────────────────────────┘
```

1. **Before every mutation** (`ADD_TASK`, `UPDATE_TASK`, `DELETE_TASK`, `MOVE_TASK`), the reducer calls `pushHistory(state)` which deep-clones the current `{ tasks, order, filters }` into a `BoardSnapshot` and prepends it to `history[]`. The future stack is cleared since a new action branches the timeline.

2. **UNDO** pops `history[0]`, restores it as current state, and pushes the current snapshot onto `future[0]`.

3. **REDO** pops `future[0]`, restores it as current state, and pushes the current snapshot onto `history[0]`.

4. **Both stacks are capped at 15** entries via `.slice(0, MAX_HISTORY_DEPTH)` to prevent memory leaks.

5. **Keyboard shortcuts**: `Cmd/Ctrl+Z` for undo, `Cmd/Ctrl+Shift+Z` for redo — bound in `Board.tsx` via a document-level `keydown` listener with proper cleanup.

### Relevant code

- Reducer: `src/reducer/boardReducer.ts` (`pushHistory`, `takeSnapshot`, `handleUndo`, `handleRedo`)
- Hook: `src/hooks/useUndoRedo.ts` (exposes `undo`, `redo`, `canUndo`, `canRedo`)

---

## Referential Equality & Re-render Prevention

### Problem

React's reconciler re-renders a component when its props change **by reference**. In a normalized store, a single task update creates a new top-level `state` object, which would naively cause every column and every card to re-render.

### Solution — Multi-layered Memoization

| Layer | Technique | Effect |
|-------|-----------|--------|
| **Column** | `React.memo` with custom `columnComparator` | Only re-renders when its own `filteredIds` list changes or a task **within that column** has a new reference. A task update in "Todo" does not re-render the "Done" column. |
| **TaskCard** | `React.memo` with custom `taskCardComparator` | Identity-checks `task` object (`prev.task === next.task`), `index`, `column`, `style.top`, and all callback references. |
| **Callback stability** | All event handlers use `useCallback` with stable `dispatch` dep | `dispatch` is referentially stable across renders (React guarantee), so `useCallback([dispatch])` handlers never change. |
| **TaskTimeDisplay** | Isolated context consumer (see below) | The 10-second tick re-renders **only** the `<TaskTimeDisplay>` leaf node, not the entire `TaskCard`. |
| **Toolbar / FilterBar** | `React.memo` (default shallow compare) | Props are primitive values and stable callbacks — no unnecessary re-renders. |

### Key Insight — Context vs. Memo

`React.memo` is **bypassed** when a context consumed **inside** the memoized component changes. The original naive approach of calling `useTimeTick()` inside `TaskCard` would force all 5,000 cards to re-render every 10 seconds.

**Fix**: Extract `TaskTimeDisplay` as a separate memoized component that is the sole context consumer. `TaskCard` never subscribes to `TimeTickContext`, so its `React.memo` boundary is never bypassed by the tick. Only the lightweight `<span>` re-renders.

---

## Stale Closure Test — The "Live Timer"

### What It Does

Every task card displays "Modified X ago" (e.g., "Modified 42s ago"), updating every 10 seconds.

### How to Trigger the Test

1. **Start the app** and add a task
2. **Wait 30+ seconds** — the timer on the card should progress through "just now" → "10s ago" → "20s ago" → "30s ago"
3. **Edit the task** (change title or description) — the timer should immediately reset to "just now" and resume ticking from there
4. **Verify no stale state**: After editing, the timer should reflect the new `updatedAt` timestamp, not the old one

### Why It Doesn't Suffer from Stale Closures

The common pitfall: `setInterval` inside `useEffect` captures the initial render's state variable. As state updates, the interval callback still references the stale closure.

**FluxBoard's approach**:

1. A single `TimeTickProvider` at the top of the tree manages one `setInterval` that updates a `now` state value every 10 seconds.
2. `TaskTimeDisplay` reads `now` via `useTimeTick()` (context) — this always returns the latest value because context subscriptions bypass stale closures entirely.
3. `task.updatedAt` is passed as a prop, which is always the latest value when the parent re-renders due to a task update.
4. `formatTimeAgo(updatedAt, now)` is a **pure function** — no captured mutable state, no stale references.

There is no `setInterval` inside any card component, and no task state is captured in a closure.

---

## Persistence Strategy

### Debounced localStorage (`useDebouncedLocalStorage`)

- Every change to `tasks` or `order` triggers an 800ms debounced write
- Filter changes are **excluded** (the effect depends only on `[tasks, order]`)
- On unmount, any pending write is flushed synchronously
- If localStorage is full, a "clear-and-retry" cycle runs
- If stored JSON is malformed on load, the app resets to a clean default state

### What Gets Persisted

`{ tasks, order }` — filters and undo/redo history are transient and never written to disk.

---

## Performance at Scale (5,000+ Tasks)

| Technique | Implementation |
|-----------|---------------|
| **Virtual scrolling** | Custom `VirtualList` component renders only visible items + overscan buffer. Kicks in automatically at >50 items per column. |
| **O(1) entity lookup** | `Record<TaskId, Task>` provides constant-time access. |
| **Batch seed** | `SEED_TASKS` reducer collects IDs in O(n) arrays, then spreads once — avoids O(n²) intermediate arrays. |
| **Isolated tick** | `TaskTimeDisplay` isolates the 10s context tick so only `<span>` elements re-render, not card subtrees. |
| **Custom memo comparators** | Column/Card comparators perform identity checks on relevant data only. |
| **Stable callbacks** | `useCallback` with stable `dispatch` dep prevents cascading re-renders from callback reference changes. |
| **`Object.freeze` (dev only)** | `deepFreeze` in the reducer catches accidental mutations in development without production overhead. |

---

## Drag & Drop

- Uses native HTML5 API (`onDragStart`, `onDragOver`, `onDrop`, `onDragEnd`)
- Visual drop indicator positioned via ref-based index calculation — does not re-render sibling cards
- **Filter awareness**: When a filter is active, `mapFilteredIndexToMaster` translates the drop position in the filtered view back to the correct index in the full master list
- Drag state is stored in refs (`useRef`) to avoid re-renders during the drag gesture

---

## Custom Hooks

| Hook | Responsibility |
|------|---------------|
| `useUndoRedo` | Exposes `undo`, `redo`, `canUndo`, `canRedo`, `historyCount`, `futureCount` |
| `useTaskOperations` | CRUD: `addTask`, `updateTask`, `deleteTask`, `moveTask`, `seedTasks` — all wrapped in stable `useCallback` |
| `useBoardDnD` | Native drag-and-drop orchestration with ref-based state, filter-aware index mapping |
| `useTaskFilters` | `useMemo`-based filtering by text (title + description) and priority; returns `filteredOrder` |
| `useDebouncedLocalStorage` | 800ms debounced persistence to localStorage with unmount flush |

---

## PWA & Offline Support

- `public/manifest.json` — app metadata, theme color, SVG icon
- `public/sw.js` — service worker with stale-while-revalidate caching strategy
- Registered in `main.tsx` on window load
- Works fully offline after first visit (all assets cached)

---

## Tech Stack

| Concern | Choice |
|---------|--------|
| Framework | React 19 (Concurrent features, StrictMode) |
| Language | TypeScript (strict, no `any`, readonly types) |
| Bundler | Vite 7 |
| Styling | Custom CSS with Material Design 3 tokens |
| State | `useReducer` + Context (no Redux/Zustand/Recoil) |
| Persistence | `localStorage` (no Firebase/Supabase) |
| DnD | Native HTML5 API (no react-dnd/pragmatic-dnd) |
| Virtualization | Custom `VirtualList` (no react-window) |
| Utilities | Hand-written `deepClone`, `deepFreeze`, `generateId` (no Lodash) |
