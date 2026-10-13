import type { Plan } from '../domain';

export const PREMIUM_FEATURES = [
  'customAccent',
  'themes',
  'habits',
  'smartPlanning',
  'focus',
  'liveActivity',
  'appIcons',
  'extraWidgets',
  'advancedInsights',
  'largeGroups',
  'dayTemplates',
] as const;

export type PremiumFeature = (typeof PREMIUM_FEATURES)[number];

export function isPro(plan: Plan): boolean {
  return plan === 'pro' || plan === 'team';
}

export function isFeatureAllowed(plan: Plan, _feature: PremiumFeature): boolean {
  return isPro(plan);
}
