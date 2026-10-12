import { canManageGroup, canWriteEvents, type GroupAccess } from '@syncday/core';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupMembers, groups, type GroupRow } from '../db/schema';
import { forbidden, notFound } from './errors';

export async function loadGroup(db: Database, groupId: string): Promise<GroupRow> {
  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.id, groupId), isNull(groups.deletedAt)))
    .limit(1);

  if (!group) throw notFound('This group no longer exists');
  return group;
}

export async function loadMembership(db: Database, groupId: string, userId: string) {
  const [member] = await db
    .select()
    .from(groupMembers)
    .where(
      and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, userId),
        isNull(groupMembers.deletedAt),
      ),
    )
    .limit(1);

  return member ?? null;
}

export interface GroupContext {
  group: GroupRow;
  access: GroupAccess;
}

/** Resolves the caller's standing, refusing anyone who is not a member at all. */
export async function requireMember(
  db: Database,
  groupId: string,
  userId: string,
): Promise<GroupContext> {
  const group = await loadGroup(db, groupId);
  const member = await loadMembership(db, groupId, userId);
  if (!member) throw notFound('This group no longer exists');

  return {
    group,
    access: { groupId, policy: group.eventPolicy, role: member.role },
  };
}

export async function requireOwner(db: Database, groupId: string, userId: string) {
  const context = await requireMember(db, groupId, userId);
  if (!canManageGroup(context.access)) throw forbidden('Only the group owner can do that');
  return context;
}

export async function requireWriter(db: Database, groupId: string, userId: string) {
  const context = await requireMember(db, groupId, userId);
  if (!canWriteEvents(context.access)) throw forbidden('You can only view this group');
  return context;
}
