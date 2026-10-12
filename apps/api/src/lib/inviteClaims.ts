import { and, eq, gt, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupInvites, type GroupInviteRow } from '../db/schema';
import { joinWithinPlan } from './groupLimits';

/**
 * Marks a usable invitation accepted in one conditional update, so of two
 * requests racing for the same one only the first gets a row back.
 */
export async function claimInvite(
  db: Database,
  which: SQL | undefined,
  userId: string,
): Promise<GroupInviteRow | null> {
  const [claimed] = await db
    .update(groupInvites)
    .set({ status: 'accepted', acceptedBy: userId, updatedAt: new Date() })
    .where(and(which, eq(groupInvites.status, 'pending'), gt(groupInvites.expiresAt, new Date())))
    .returning();
  return claimed ?? null;
}

async function releaseInvite(db: Database, inviteId: string, userId: string) {
  await db
    .update(groupInvites)
    .set({ status: 'pending', acceptedBy: null, updatedAt: new Date() })
    .where(
      and(
        eq(groupInvites.id, inviteId),
        eq(groupInvites.status, 'accepted'),
        eq(groupInvites.acceptedBy, userId),
      ),
    );
}

/**
 * Seats the person the claimed invitation was given to. A full or vanished
 * group hands the invitation back, so it still works once there is room.
 * True when a seat was newly taken, so the owner only hears about real arrivals.
 */
export async function admit(db: Database, invite: GroupInviteRow, userId: string): Promise<boolean> {
  try {
    return await joinWithinPlan(db, invite.groupId, userId, invite.role);
  } catch (error) {
    await releaseInvite(db, invite.id, userId);
    throw error;
  }
}
