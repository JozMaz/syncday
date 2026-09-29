import type { Plan } from '@scheduler/core';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';

const API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;

/** Must match the entitlement id set up in RevenueCat and read by the webhook. */
export const PRO_ENTITLEMENT = 'pro';

let configured = false;

/** Off in Expo Go, on Android, and in any build without a key. */
export function purchasesEnabled(): boolean {
  return Platform.OS === 'ios' && Boolean(API_KEY);
}

export function planFrom(info: CustomerInfo): Plan {
  return info.entitlements.active[PRO_ENTITLEMENT] ? 'pro' : 'free';
}

/**
 * Ties purchases to our account id, which is also what the webhook receives,
 * so a purchase on one device follows the account everywhere.
 */
export async function identifyPurchaser(accountId: string | null): Promise<CustomerInfo | null> {
  if (!purchasesEnabled()) return null;

  if (!configured) {
    Purchases.configure({ apiKey: API_KEY!, appUserID: accountId });
    configured = true;
    return Purchases.getCustomerInfo();
  }

  if (accountId) return (await Purchases.logIn(accountId)).customerInfo;
  if (!(await Purchases.isAnonymous())) return Purchases.logOut();
  return Purchases.getCustomerInfo();
}
