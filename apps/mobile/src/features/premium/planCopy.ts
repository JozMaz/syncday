import type { PurchasesPackage } from 'react-native-purchases';
import { t } from '@/i18n';

export function planTitle(pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL':
      return t('premium.yearly');
    case 'MONTHLY':
      return t('premium.monthly');
    case 'LIFETIME':
      return t('premium.lifetime');
    default:
      return pkg.product.title;
  }
}

/** What a year saves over twelve months, when both are on offer. */
export function yearlySaving(packages: PurchasesPackage[]): number | null {
  const yearly = packages.find((pkg) => pkg.packageType === 'ANNUAL');
  const monthly = packages.find((pkg) => pkg.packageType === 'MONTHLY');
  if (!yearly || !monthly || monthly.product.price <= 0) return null;
  const saving = 1 - yearly.product.price / (monthly.product.price * 12);
  return saving > 0.05 ? Math.round(saving * 100) : null;
}

export function planDetail(pkg: PurchasesPackage): string | null {
  if (pkg.packageType === 'ANNUAL' && pkg.product.pricePerMonthString) {
    return t('premium.perMonth', { price: pkg.product.pricePerMonthString });
  }
  if (pkg.packageType === 'LIFETIME') return t('premium.oncePaid');
  return null;
}
