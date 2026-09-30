import { normaliseEmail } from '@scheduler/core';
import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, users } from '../db/schema';
import type { Env } from './env';
import { fullNameOf } from './profile';
import { notifyUsers } from './push';

type PushEnv = Pick<Env, 'EXPO_ACCESS_TOKEN'>;

interface InviteNotice {
  email: string;
  actorId: string;
  groupName: string;
  inviterName: string | null;
}

/**
 * Only a verified address hears about an invitation, matching the in-app list:
 * otherwise whoever signed up with someone else's address would learn which
 * groups that person is being asked into.
 */
export async function notifyInvitee(db: Database, env: PushEnv, notice: InviteNotice) {
  try {
    const [invitee] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          sql`lower(${users.email}) = ${normaliseEmail(notice.email)}`,
          eq(users.emailVerified, true),
        ),
      )
      .limit(1);
    if (!invitee || invitee.id === notice.actorId) return;

    await notifyUsers(db, env, [invitee.id], {
      title: notice.groupName,
      body: `${notice.inviterName ?? 'Someone'} invited you to join`,
      data: { type: 'invite' },
    });
  } catch (error) {
    console.error('invite push failed', error);
  }
}

export async function notifyJoined(db: Database, env: PushEnv, groupId: string, userId: string) {
  try {
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
    if (!group || group.ownerId === userId) return;

    const [joiner] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const name = (joiner && fullNameOf(joiner)) ?? 'Someone';

    await notifyUsers(db, env, [group.ownerId], {
      title: group.name,
      body: `${name} joined ${group.name}`,
      data: { type: 'member', groupId },
    });
  } catch (error) {
    console.error('join push failed', error);
  }
}
