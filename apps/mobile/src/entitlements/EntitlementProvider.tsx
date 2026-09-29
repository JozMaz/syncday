import { isFeatureAllowed, type Plan, type PremiumFeature } from '@scheduler/core';
import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSession } from '@/sync';
import { readCachedPlan, writeCachedPlan } from './cache';
import { devPlanOverride } from './devOverride';
import { useStorePlan } from './useStorePlan';

export interface EntitlementState {
  plan: Plan;
  isPro: boolean;
  can: (feature: PremiumFeature) => boolean;
}

export const EntitlementContext = createContext<EntitlementState | null>(null);

/**
 * Pro if either the App Store or the account says so. The store answers the
 * moment a purchase lands; the account follows once the webhook has run, and
 * is what the other devices on the account go by.
 */
export function EntitlementProvider({ children }: { children: ReactNode }) {
  const { account, refresh } = useSession();
  const [cachedPlan] = useState(readCachedPlan);
  const accountPlan = account?.plan ?? null;
  const storePlan = useStorePlan(account?.id ?? null);

  const known = storePlan === 'pro' || accountPlan === 'pro' ? 'pro' : (accountPlan ?? storePlan);
  const plan: Plan = devPlanOverride() ?? known ?? cachedPlan ?? 'free';

  useEffect(() => {
    if (known) writeCachedPlan(known);
  }, [known]);

  // The store has the purchase but the account has not caught up: fetch it again.
  useEffect(() => {
    if (storePlan === 'pro' && accountPlan === 'free') void refresh();
  }, [storePlan, accountPlan, refresh]);

  const value = useMemo<EntitlementState>(
    () => ({
      plan,
      isPro: plan === 'pro',
      can: (feature) => isFeatureAllowed(plan, feature),
    }),
    [plan],
  );

  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>;
}
