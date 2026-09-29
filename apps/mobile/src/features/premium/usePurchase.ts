import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { PRO_ENTITLEMENT } from '@/entitlements';
import { t } from '@/i18n';
import { useSession } from '@/sync';

const cancelled = (error: unknown) =>
  typeof error === 'object' && error !== null && 'userCancelled' in error && error.userCancelled;

/**
 * Buying and restoring both end by reading the account back; on the paywall
 * they also close it.
 */
export function usePurchase({ closeOnSuccess = true } = {}) {
  const router = useRouter();
  const { refresh } = useSession();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await refresh();
      if (closeOnSuccess) router.back();
    } catch (error) {
      if (!cancelled(error)) {
        Alert.alert(t('premium.failed'), error instanceof Error ? error.message : String(error));
      }
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    buy: (pkg: PurchasesPackage) => run(() => Purchases.purchasePackage(pkg)),
    restore: () =>
      run(async () => {
        const info = await Purchases.restorePurchases();
        if (!info.entitlements.active[PRO_ENTITLEMENT]) throw new Error(t('premium.nothingToRestore'));
      }),
  };
}
