import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

const TimeTickContext = createContext<number>(Date.now());

const TICK_INTERVAL_MS = 10_000;

export function TimeTickProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
    }, TICK_INTERVAL_MS);

    return () => clearInterval(id);
  }, []);

  return (
    <TimeTickContext.Provider value={now}>
      {children}
    </TimeTickContext.Provider>
  );
}

export function useTimeTick(): number {
  return useContext(TimeTickContext);
}
