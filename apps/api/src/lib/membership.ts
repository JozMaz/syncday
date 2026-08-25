import { accessLookup, type AccessLookup, type GroupAccess } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupMembers, groups } from '../db/schema';

/**
 * Every group the caller belongs to, with the policy in force. One query
 * feeds both the sync filter and the route guards, so a permission cannot be
 * enforced in one place and forgotten in the other.
 */
export async function loadAccess(db: Database, userId: string): Promise<GroupAccess[]> {
  const rows = await db
    .select({
      groupId: groups.id,
      policy: groups.eventPolicy,
      role: groupMembers.role,
    })
    .from(groupMembers)
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(
      and(
        eq(groupMembers.userId, userId),
        isNull(groupMembers.deletedAt),
        isNull(groups.deletedAt),
      ),
    );

  return rows;
}

export interface Membership {
  entries: GroupAccess[];
  lookup: AccessLookup;
  groupIds: string[];
}

export async function loadMembership(db: Database, userId: string): Promise<Membership> {
  const entries = await loadAccess(db, userId);
  return {
    entries,
    lookup: accessLookup(entries),
    groupIds: entries.map((entry) => entry.groupId),
  };
}
