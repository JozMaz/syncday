import type { Plan } from '@scheduler/core';
import { useEffect, useState } from 'react';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import { identifyPurchaser, planFrom, purchasesEnabled } from './purchases';

/** What the App Store says right now, or null before it has answered. */
export function useStorePlan(accountId: string | null): Plan | null {
  const [plan, setPlan] = useState<Plan | null>(null);

  useEffect(() => {
    if (!purchasesEnabled()) return;
    let live = true;
    const update = (info: CustomerInfo) => {
      if (live) setPlan(planFrom(info));
    };

    void identifyPurchaser(accountId)
      .then((info) => {
        if (info) update(info);
        Purchases.addCustomerInfoUpdateListener(update);
      })
      .catch(() => undefined);

    return () => {
      live = false;
      Purchases.removeCustomerInfoUpdateListener(update);
    };
  }, [accountId]);

  return plan;
}
