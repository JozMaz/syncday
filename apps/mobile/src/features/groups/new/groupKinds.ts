import type { AccountType, EventPolicy } from '@scheduler/core';

export { createGroupSetup } from '../createGroupSetup';

export type GroupKind = Exclude<AccountType, 'personal'>;

export const GROUP_KINDS: readonly GroupKind[] = ['family', 'business', 'group'];

/** A family plans together, a business lets leads plan, a club's coach plans. */
export const DEFAULT_POLICY: Record<AccountType, EventPolicy> = {
  personal: 'everyone',
  family: 'everyone',
  business: 'editors',
  group: 'owner',
};

export function kindFor(type: AccountType | null | undefined): GroupKind {
  return type && type !== 'personal' ? type : 'family';
}
