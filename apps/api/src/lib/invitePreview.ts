import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, users, type GroupInviteRow } from '../db/schema';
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
