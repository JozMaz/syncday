import { normaliseEmail } from '@syncday/core';
import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, invitePushes, users } from '../db/schema';
import { apnsConfig } from './apns';
import { fullNameOf } from './profile';
import { notifyUsers, type PushEnv } from './push';

interface InviteNotice {
  groupId: string;
  email: string;
  actorId: string;
  groupName: string;
  inviterName: string | null;
}

/**
 * One upsert, so of several resends racing only one wins: true when this person
 * has not been pushed about this group in the last day.
 */
async function claimInvitePush(db: Database, userId: string, groupId: string): Promise<boolean> {
  const claimed = await db
    .insert(invitePushes)
    .values({ userId, groupId })
    .onConflictDoUpdate({
      target: [invitePushes.userId, invitePushes.groupId],
      set: { pushedAt: sql`now()` },
      setWhere: sql`${invitePushes.pushedAt} < now() - interval '1 day'`,
    })
    .returning({ userId: invitePushes.userId });
  return claimed.length > 0;
}

/**
 * Only a verified address hears about an invitation, matching the in-app list:
 * otherwise whoever signed up with someone else's address would learn which
 * groups that person is being asked into. A resend emails again but never
 * pushes the same person about the same group twice in a day.
 */
export async function notifyInvitee(db: Database, env: PushEnv, notice: InviteNotice) {
  if (!apnsConfig(env)) return;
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
    if (!(await claimInvitePush(db, invitee.id, notice.groupId))) return;

    await notifyUsers(db, env, [invitee.id], {
      title: notice.groupName,
      body: `${notice.inviterName ?? 'Someone'} invited you to join`,
      localized: notice.inviterName
        ? { key: '%@ invited you to join', args: [notice.inviterName] }
        : { key: "You're invited to join", args: [] },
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
    const known = joiner ? fullNameOf(joiner) : null;
    const name = known ?? 'Someone';

    await notifyUsers(db, env, [group.ownerId], {
      title: group.name,
      body: `${name} joined ${group.name}`,
      localized: known
        ? { key: '%@ joined %@', args: [known, group.name] }
        : { key: 'Someone new joined %@', args: [group.name] },
      data: { type: 'member', groupId },
    });
  } catch (error) {
    console.error('join push failed', error);
  }
}
