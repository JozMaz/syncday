import type { ReactNode } from 'react';
import { useSession } from '@/sync';
import { BootScreen } from '@/providers/BootScreen';
import { AuthScreen } from './AuthScreen';

/**
 * An account is required: groups, invitations and the name on a shared event
 * all need an identity, and an app that works both with and without one would
 * carry two versions of every screen.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { account, loading } = useSession();

  if (loading) return <BootScreen />;
  if (!account) return <AuthScreen />;
  return <>{children}</>;
}
