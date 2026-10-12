import { isInviteUsable } from '@syncday/core';
import { and, count, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupMembers, groups, users, type GroupInviteRow } from '../db/schema';
import { fullNameOf } from './profile';

async function inviterName(db: Database, invite: GroupInviteRow) {
  const [inviter] = await db.select().from(users).where(eq(users.id, invite.invitedBy)).limit(1);
  return inviter ? fullNameOf(inviter) : null;
}

export async function describeInvite(db: Database, invite: GroupInviteRow) {
  const [group] = await db.select().from(groups).where(eq(groups.id, invite.groupId)).limit(1);

  return {
    id: invite.id,
    groupId: invite.groupId,
    groupName: group?.name ?? 'Shared schedule',
    email: invite.email,
    invitedByName: await inviterName(db, invite),
    role: invite.role,
    status: invite.status,
    expiresAt: invite.expiresAt.toISOString(),
    createdAt: invite.createdAt.toISOString(),
  };
}

/** Enough to ask "Join this group?" before accepting; null when the link leads nowhere usable. */
export async function previewInvite(db: Database, invite: GroupInviteRow) {
  if (!isInviteUsable({ status: invite.status, expiresAt: invite.expiresAt.toISOString() })) return null;

  const [group] = await db
    .select({ name: groups.name })
    .from(groups)
    .where(and(eq(groups.id, invite.groupId), isNull(groups.deletedAt)))
    .limit(1);
  if (!group) return null;

  const [members] = await db
    .select({ n: count() })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, invite.groupId), isNull(groupMembers.deletedAt)));

  return {
    groupName: group.name,
    invitedByName: await inviterName(db, invite),
    role: invite.role,
    memberCount: members?.n ?? 0,
  };
}
