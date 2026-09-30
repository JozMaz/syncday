import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { sync, syncNow, type SyncOutcome } from './engine';
import { hasPendingChanges } from './push';
import { useLocalChanges } from './useLocalChanges';

const DEBOUNCE_MS = 1500;
/** Nothing reports the network coming back, so an offline round tries again. */
const OFFLINE_RETRY_MS = 30_000;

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
  }, []);

  // Rows a pull just applied land here too; only a local edit leaves one pending.
  useLocalChanges(() => {
    void hasPendingChanges().then((pending) => {
      if (pending) void syncNow().then(setOutcome);
    });
  }, DEBOUNCE_MS);

  useEffect(() => {
    if (outcome?.status !== 'failed' || outcome.reason !== 'offline') return;
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') void sync().then(setOutcome);
    }, OFFLINE_RETRY_MS);
    return () => clearTimeout(timer);
  }, [outcome]);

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
