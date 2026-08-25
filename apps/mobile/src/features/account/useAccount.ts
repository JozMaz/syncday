import { useCallback, useEffect, useState } from 'react';
import {
  isAppleSignInAvailable,
  signInWithApple,
  signInWithGoogleToken,
  useSession,
  type Account,
} from '@/sync';

export interface AccountState {
  signedIn: boolean;
  appleAvailable: boolean;
  user: Account | null;
  busy: boolean;
  error: string | null;
  /** Lets a provider button surface its own failure through the shared banner. */
  fail: (message: string) => void;
  withApple: () => Promise<void>;
  withGoogle: (idToken: string) => Promise<void>;
  leave: () => Promise<void>;
}

/**
 * Signing in writes straight into the session, so the gate around the app sees
 * the new account without a second read from storage.
 */
export function useAccount(): AccountState {
  const session = useSession();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setAppleAvailable(await isAppleSignInAvailable().catch(() => false));
    })();
  }, []);

  const run = useCallback(
    async (action: () => Promise<Account | null>) => {
      setBusy(true);
      setError(null);
      try {
        const account = await action();
        if (account) session.adopt(account);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setBusy(false);
      }
    },
    [session],
  );

  return {
    signedIn: session.account !== null,
    appleAvailable,
    user: session.account,
    busy,
    error,
    fail: setError,
    withApple: () => run(signInWithApple),
    withGoogle: (idToken: string) => run(() => signInWithGoogleToken(idToken)),
    leave: async () => {
      setBusy(true);
      await session.leave();
      setBusy(false);
    },
  };
}
