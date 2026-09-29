import { canCreateGroup, groupLimits } from '@scheduler/core';
import { useEntitlement } from '@/entitlements';
import { useGroups } from '@/hooks';

/**
 * Only owners create and invite, so the owner's plan is the viewer's own here.
 * The server checks again against the account, which is what really counts.
 */
export function useGroupLimits() {
  const { plan } = useEntitlement();
  const { groups } = useGroups();
  const ownedCount = groups.filter((summary) => summary.access.role === 'owner').length;
  const { maxMembers } = groupLimits(plan);

  return {
    ownedCount,
    canCreate: canCreateGroup(plan, ownedCount),
    seatsFor: (memberCount: number, pending: number) => ({
      used: memberCount + pending,
      max: maxMembers,
      full: memberCount + pending >= maxMembers,
    }),
  };
}
