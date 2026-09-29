import type { AccountType, ColorKey, PremiumFeature } from '@scheduler/core';
import type { TranslationKey } from '@/i18n';

export interface Benefit {
  feature: PremiumFeature;
  symbol: string;
  color: ColorKey;
  title: TranslationKey;
  body: TranslationKey;
}

export const BENEFITS: readonly Benefit[] = [
  {
    feature: 'habits',
    symbol: 'drop.fill',
    color: 'sky',
    title: 'premium.habitsTitle',
    body: 'premium.habitsBody',
  },
  {
    feature: 'smartPlanning',
    symbol: 'sparkles',
    color: 'violet',
    title: 'premium.planningTitle',
    body: 'premium.planningBody',
  },
  {
    feature: 'focus',
    symbol: 'timer',
    color: 'coral',
    title: 'premium.focusTitle',
    body: 'premium.focusBody',
  },
  {
    feature: 'themes',
    symbol: 'paintpalette.fill',
    color: 'pink',
    title: 'premium.themesTitle',
    body: 'premium.themesBody',
  },
  {
    feature: 'largeGroups',
    symbol: 'person.3.fill',
    color: 'teal',
    title: 'premium.groupsTitle',
    body: 'premium.groupsBody',
  },
  {
    feature: 'advancedInsights',
    symbol: 'chart.line.uptrend.xyaxis',
    color: 'green',
    title: 'premium.insightsTitle',
    body: 'premium.insightsBody',
  },
];

/** Features that share a benefit row, so a gate can point at the right one. */
const BENEFIT_FOR: Partial<Record<PremiumFeature, PremiumFeature>> = {
  customAccent: 'themes',
  appIcons: 'themes',
  extraWidgets: 'themes',
  liveActivity: 'focus',
};

/** What each kind of account cares about most, pitched in that order. */
const ORDER: Record<AccountType, PremiumFeature[]> = {
  personal: ['habits', 'smartPlanning', 'focus', 'themes', 'advancedInsights', 'largeGroups'],
  family: ['habits', 'largeGroups', 'smartPlanning', 'themes', 'focus', 'advancedInsights'],
  business: ['largeGroups', 'advancedInsights', 'focus', 'smartPlanning', 'habits', 'themes'],
  group: ['largeGroups', 'smartPlanning', 'advancedInsights', 'themes', 'habits', 'focus'],
};

/** The benefit behind `feature` first, then the rest in the order that suits the account. */
export function benefitsFor(
  type: AccountType | null,
  feature: PremiumFeature | undefined,
): readonly Benefit[] {
  const order = ORDER[type ?? 'personal'];
  const lead = feature ? (BENEFIT_FOR[feature] ?? feature) : undefined;
  const rank = (benefit: Benefit) =>
    benefit.feature === lead ? -1 : order.indexOf(benefit.feature);
  return [...BENEFITS].sort((a, b) => rank(a) - rank(b));
}
