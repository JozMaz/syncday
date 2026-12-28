import type { AccountType } from '@syncday/core';

/** How a shared invitation is worded. Groups have no type, so the inviter's account decides. */
export type InviteKind = 'family' | 'team' | 'group';

export function inviteKindOf(type: AccountType | null | undefined): InviteKind {
  if (type === 'family') return 'family';
  if (type === 'business') return 'team';
  return 'group';
}
