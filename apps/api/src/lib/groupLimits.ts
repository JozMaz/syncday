import {
  canCreateGroup,
  canInvite,
  canJoin,
  groupLimits,
  type Plan,
  type Seats,
} from '@scheduler/core';
import { and, count, eq, gt, isNull, ne } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupInvites, groupMembers, groups, users, type GroupRow } from '../db/schema';
import { limitReached } from './errors';
import { effectivePlan } from './planSync';

/** From the database, never the token: a token minted before a lapse still says pro. */
export async function planOf(db: Database, userId: string): Promise<Plan> {
  const [user] = await db
    .select({ plan: users.plan, expiresAt: users.planExpiresAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ? effectivePlan({ plan: user.plan, planExpiresAt: user.expiresAt }) : 'free';
}

export async function ownedGroupCount(db: Database, userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(groups)
    .where(and(eq(groups.ownerId, userId), isNull(groups.deletedAt)));
  return row?.n ?? 0;
}

async function memberCount(db: Database, groupId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), isNull(groupMembers.deletedAt)));
  return row?.n ?? 0;
}

/** A re-invite to `exceptEmail` replaces its old invitation, so that one is not counted. */
export async function seatUsage(
  db: Database,
  groupId: string,
  exceptEmail?: string,
): Promise<Seats> {
  const [pending] = await db
    .select({ n: count() })
    .from(groupInvites)
    .where(
      and(
        eq(groupInvites.groupId, groupId),
        eq(groupInvites.status, 'pending'),
        gt(groupInvites.expiresAt, new Date()),
        exceptEmail ? ne(groupInvites.email, exceptEmail) : undefined,
      ),
    );
  return { members: await memberCount(db, groupId), pending: pending?.n ?? 0 };
}

export async function assertCanCreateGroup(db: Database, userId: string) {
  const plan = await planOf(db, userId);
  if (!canCreateGroup(plan, await ownedGroupCount(db, userId))) {
    throw limitReached('group_limit', 'Free accounts can run one group. Upgrade for more.');
  }
}

export async function assertCanInvite(db: Database, group: GroupRow, email: string) {
  const plan = await planOf(db, group.ownerId);
  if (!canInvite(plan, await seatUsage(db, group.id, email))) {
    const max = groupLimits(plan).maxMembers;
    throw limitReached('member_limit', `This group is full (${max} people).`);
  }
}

export async function assertCanJoin(db: Database, group: GroupRow) {
  const plan = await planOf(db, group.ownerId);
  if (!canJoin(plan, await memberCount(db, group.id))) {
    throw limitReached('member_limit', 'This group is full. Ask its owner to make room.');
  }
}

/**
 * Stamps each group with its owner's plan: members' devices use it to unlock
 * shared Pro features the owner is paying for.
 */
export async function withOwnerPlans<T extends { ownerId: string }>(
  db: Database,
  rows: T[],
): Promise<(T & { ownerPlan: Plan })[]> {
  const owners = [...new Set(rows.map((row) => row.ownerId))];
  const plans = new Map(await Promise.all(owners.map(async (id) => [id, await planOf(db, id)] as const)));
  return rows.map((row) => ({ ...row, ownerPlan: plans.get(row.ownerId) ?? 'free' }));
}
