import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm';
import type { Database } from '../db/client';
import {
  emailTokens,
  feedback,
  groupInvites,
  groupMembers,
  groups,
  pushTokens,
  sessions,
  userDevices,
  users,
} from '../db/schema';
import { PRIVATE_TABLES, SHARED_TABLES } from '../db/syncTables';

const avatarKey = (url: string | null) => url?.match(/^\/v1\/avatars\/([0-9a-f]{32})$/)?.[1] ?? null;

/**
 * Removes an account and what is theirs alone, the way App Store review asks.
 * Personal rows go outright. Anything others can see is tombstoned rather than
 * deleted, so their devices learn it went on the next pull: the groups the
 * person owned (with their membership), their place in other groups, and what
 * they added to them. The user row stays, stripped of everything identifying,
 * so those tombstones still point somewhere. Each step is safe to repeat, so a
 * request cut off halfway can simply be sent again.
 */
export async function deleteAccount(db: Database, userId: string, avatars?: R2Bucket): Promise<boolean> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return false;
  const now = new Date();
  const tombstone = { deletedAt: now, updatedAt: now };

  const owned = (await db.select({ id: groups.id }).from(groups).where(eq(groups.ownerId, userId))).map((row) => row.id);
  if (owned.length > 0) {
    await db.update(groups).set(tombstone).where(and(inArray(groups.id, owned), isNull(groups.deletedAt)));
    await db
      .update(groupMembers)
      .set(tombstone)
      .where(and(inArray(groupMembers.groupId, owned), isNull(groupMembers.deletedAt)));
  }
  await db
    .update(groupMembers)
    .set(tombstone)
    .where(and(eq(groupMembers.userId, userId), isNull(groupMembers.deletedAt)));

  for (const table of Object.values(SHARED_TABLES)) {
    await db
      .update(table)
      .set({ ...tombstone, clientUpdatedAt: now })
      .where(and(eq(table.userId, userId), isNotNull(table.groupId), isNull(table.deletedAt)));
    await db.delete(table).where(and(eq(table.userId, userId), isNull(table.groupId)));
  }
  for (const table of Object.values(PRIVATE_TABLES)) {
    await db.delete(table).where(eq(table.userId, userId));
  }

  await db.delete(groupInvites).where(and(eq(groupInvites.invitedBy, userId), eq(groupInvites.status, 'pending')));
  await db.delete(pushTokens).where(eq(pushTokens.userId, userId));
  await db.delete(userDevices).where(eq(userDevices.userId, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await db.delete(emailTokens).where(eq(emailTokens.userId, userId));
  await db.delete(feedback).where(eq(feedback.userId, userId));

  await db
    .update(users)
    .set({
      email: null,
      appleSub: null,
      googleSub: null,
      firstName: null,
      lastName: null,
      avatarUrl: null,
      color: null,
      passwordHash: null,
      emailVerified: false,
      onboardedAt: null,
      plan: 'free',
      planExpiresAt: null,
      planSource: null,
      accountType: null,
      deletedAt: now,
      updatedAt: now,
    })
    .where(eq(users.id, userId));

  const key = avatarKey(user.avatarUrl);
  if (key && avatars) await avatars.delete(`avatars/${key}`).catch(() => undefined);
  return true;
}
