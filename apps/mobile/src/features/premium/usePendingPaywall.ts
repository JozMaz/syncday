import { kv } from '@/storage/kv';
import { useEffect } from 'react';
import { usePaywall } from './usePaywall';

/** Set by onboarding when someone asks to see Pro before the app itself has opened. */
export const PENDING_PAYWALL_KEY = 'onboarding.pendingPaywall';

export function usePendingPaywall() {
  const openPaywall = usePaywall();

  useEffect(() => {
    if (!kv.get(PENDING_PAYWALL_KEY)) return;
    kv.remove(PENDING_PAYWALL_KEY);
    openPaywall();
  }, [openPaywall]);
}
