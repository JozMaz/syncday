import type { ColorKey } from './common';

export const ACCOUNT_TYPES = ['personal', 'family', 'business', 'group'] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export interface AccountProfile {
  symbol: string;
  color: ColorKey;
  /** Types built around other people start by creating a group for them. */
  createsGroup: boolean;
}

/**
 * What the chosen type changes: the look of onboarding and which benefits are
 * pitched first. It never locks anything away.
 */
export const ACCOUNT_PROFILES: Record<AccountType, AccountProfile> = {
  personal: { symbol: 'person.fill', color: 'blue', createsGroup: false },
  family: { symbol: 'figure.2.and.child.holdinghands', color: 'pink', createsGroup: true },
  business: { symbol: 'briefcase.fill', color: 'indigo', createsGroup: true },
  group: { symbol: 'person.3.fill', color: 'teal', createsGroup: true },
};

export function isAccountType(value: unknown): value is AccountType {
  return typeof value === 'string' && (ACCOUNT_TYPES as readonly string[]).includes(value);
}
