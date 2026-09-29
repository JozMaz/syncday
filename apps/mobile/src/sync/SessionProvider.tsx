import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authedRequest } from './client';
import { signOut as endSession } from './auth';
import { readAccount, writeAccount, type Account } from './session';

export interface SessionState {
  account: Account | null;
  /** Null while the stored account is still being read. */
  loading: boolean;
  adopt: (account: Account) => void;
  refresh: () => Promise<void>;
  leave: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

/**
 * The signed-in account, held once for the whole app. Everything that has to
 * know whose events these are — the author badge, group roles, edit rights —
 * reads it from here rather than hitting storage again.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setAccount(await readAccount().catch(() => null));
      setLoading(false);
    })();
  }, []);

  const refresh = useCallback(async () => {
    try {
      const fresh = await authedRequest<Account>('/v1/me');
      await writeAccount(fresh);
      setAccount(fresh);
    } catch {
      // Offline or expired: the stored account stays good enough to render.
    }
  }, []);

  // Stored as well as held, so a step finished just before the app is closed
  // does not come back on the next launch.
  const adopt = useCallback((next: Account) => {
    setAccount(next);
    void writeAccount(next);
  }, []);

  const leave = useCallback(async () => {
    await endSession();
    setAccount(null);
  }, []);

  const value = useMemo<SessionState>(
    () => ({ account, loading, adopt, refresh, leave }),
    [account, loading, adopt, refresh, leave],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside <SessionProvider>');
  return context;
}

/** The signed-in account's id, or null before sign-in completes. */
export function useViewerId(): string | null {
  return useSession().account?.id ?? null;
}
