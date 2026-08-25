import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
// Reached directly rather than through the barrel: the hooks barrel pulls in
// hooks that read the session from this module, which is a require cycle.
import { useScheduleSource } from '@/hooks/useSchedule';
import { sync, syncNow, type SyncOutcome } from './engine';

const DEBOUNCE_MS = 1500;

export interface SyncState {
  outcome: SyncOutcome | null;
  running: boolean;
  runNow: () => Promise<void>;
}

const SyncContext = createContext<SyncState | null>(null);

/**
 * Single owner of the sync loop. Mounting it once avoids duplicate debounce
 * timers and app-state listeners fighting over the same engine.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { rules, overrides } = useScheduleSource();
  const [outcome, setOutcome] = useState<SyncOutcome | null>(null);
  const [running, setRunning] = useState(false);

  const runNow = useCallback(async () => {
    setRunning(true);
    setOutcome(await syncNow());
    setRunning(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void sync().then(setOutcome), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [rules, overrides, runNow]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void runNow();
    });
    return () => subscription.remove();
  }, [runNow]);

  const value = useMemo<SyncState>(
    () => ({ outcome, running, runNow }),
    [outcome, running, runNow],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSyncState(): SyncState {
  const context = useContext(SyncContext);
  if (!context) throw new Error('useSyncState must be used inside <SyncProvider>');
  return context;
}
