import type { ReactNode } from 'react';
import { useSession } from '@/sync';
import { BootScreen } from '@/providers/BootScreen';
import { AuthScreen } from './AuthScreen';
import { ProfileSetupScreen } from './ProfileSetupScreen';

/**
 * An account is required: groups, invitations and the name on a shared event
 * all need an identity, and an app that works both with and without one would
 * carry two versions of every screen.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { account, loading } = useSession();

  if (loading) return <BootScreen />;
  if (!account) return <AuthScreen />;
  // An account without a name has nothing to show next to a shared event, so
  // the profile step stands between signing up and the app itself.
  if (!account.onboarded) return <ProfileSetupScreen />;
  return <>{children}</>;
}
