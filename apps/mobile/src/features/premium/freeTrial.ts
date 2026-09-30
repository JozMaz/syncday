import type { PurchasesPackage } from 'react-native-purchases';
import { t } from '@/i18n';

const DAYS_PER_UNIT: Record<string, number> = { DAY: 1, WEEK: 7 };

/**
 * A free introductory period on the product, whether or not this person can
 * still take it: `length` reads "7-day", `span` reads "7 days".
 */
export function freeTrialOf(pkg: PurchasesPackage) {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price > 0) return null;

  const perUnit = DAYS_PER_UNIT[intro.periodUnit];
  const count = intro.periodNumberOfUnits;
  if (perUnit) {
    const days = count * perUnit;
    return { length: t('premium.trialDays', { days }), span: t('premium.trialSpanDays', { days }) };
  }
  const months = intro.periodUnit === 'YEAR' ? count * 12 : count;
  return {
    length: t('premium.trialMonths', { months }),
    span: months === 1 ? t('premium.trialSpanMonth') : t('premium.trialSpanMonths', { months }),
  };
}

/** "€29.99 a year": what the plan costs once the trial is over. */
export function priceAfterTrial(pkg: PurchasesPackage): string {
  const { priceString } = pkg.product;
  if (pkg.packageType === 'ANNUAL') return t('premium.perYearAfter', { price: priceString });
  if (pkg.packageType === 'MONTHLY') return t('premium.perMonthAfter', { price: priceString });
  return priceString;
}
