import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { freeTrialOf } from './freeTrial';

/**
 * Products whose free trial this person can still take. The App Store offers a
 * trial once per subscription group, so someone who had one sees full prices;
 * an unknown answer counts as no, as RevenueCat advises. Google Play only
 * hands out an offer the account qualifies for, so a trial it lists is real.
 */
export function useTrialEligibility(packages: PurchasesPackage[]): ReadonlySet<string> {
  const [eligible, setEligible] = useState<ReadonlySet<string>>(new Set());
  const ids = packages.filter((pkg) => freeTrialOf(pkg)).map((pkg) => pkg.product.identifier);
  const key = ids.join(',');

  useEffect(() => {
    if (ids.length === 0) return;
    if (Platform.OS === 'android') {
      setEligible(new Set(ids));
      return;
    }
    Purchases.checkTrialOrIntroductoryPriceEligibility(ids)
      .then((answers) =>
        setEligible(
          new Set(
            ids.filter(
              (id) =>
                answers[id]?.status ===
                Purchases.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
            ),
          ),
        ),
      )
      .catch(() => setEligible(new Set()));
  }, [key]);

  return eligible;
}
