import { useEffect, useState } from 'react';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { purchasesEnabled } from '@/entitlements';

export interface PlansState {
  packages: PurchasesPackage[];
  loading: boolean;
  error: string | null;
}

/** The current offering's packages, yearly first since that is the one to pitch. */
export function usePlans(): PlansState {
  const [state, setState] = useState<PlansState>({ packages: [], loading: true, error: null });

  useEffect(() => {
    if (!purchasesEnabled()) {
      setState({ packages: [], loading: false, error: null });
      return;
    }
    Purchases.getOfferings()
      .then((offerings) => {
        const packages = [...(offerings.current?.availablePackages ?? [])].sort(
          (a, b) => rank(a) - rank(b),
        );
        setState({ packages, loading: false, error: null });
      })
      .catch((error: Error) => setState({ packages: [], loading: false, error: error.message }));
  }, []);

  return state;
}

const ORDER = ['ANNUAL', 'MONTHLY', 'LIFETIME'];

function rank(pkg: PurchasesPackage) {
  const index = ORDER.indexOf(pkg.packageType);
  return index === -1 ? ORDER.length : index;
}
