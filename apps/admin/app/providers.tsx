'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { LoginScreen } from '@/components/LoginScreen';
import { Shell } from '@/components/Shell';
import { useSignedIn } from '@/lib/useSignedIn';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
      }),
  );
  const signedIn = useSignedIn();

  // Tokens live in sessionStorage, which only exists once the page runs in the browser.
  if (signedIn === null) return null;

  return (
    <QueryClientProvider client={client}>
      {signedIn ? <Shell>{children}</Shell> : <LoginScreen />}
    </QueryClientProvider>
  );
}
