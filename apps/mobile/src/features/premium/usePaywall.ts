import type { PremiumFeature } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';

export function usePaywall() {
  const router = useRouter();
  return useCallback(
    (feature?: PremiumFeature) =>
      router.push({ pathname: '/paywall', params: feature ? { feature } : {} }),
    [router],
  );
}
