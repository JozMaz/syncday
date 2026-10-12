import { groupLimits, newId, type GroupRole, type Plan } from '@syncday/core';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupMembers, groups, users } from '../db/schema';
import { limitReached, notFound, unauthorized } from './errors';
import { insertGroup, insertInvite, insertMember } from './groupWrites';
import { INVITE_QUOTA, tooManyInvites } from './inviteQuota';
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

async function ownerPlanOf(db: Database, groupId: string): Promise<Plan> {
  const [owner] = await db
    .select({ plan: users.plan, planExpiresAt: users.planExpiresAt })
    .from(groups)
    .innerJoin(users, eq(users.id, groups.ownerId))
    .where(eq(groups.id, groupId))
    .limit(1);
  return owner ? effectivePlan(owner) : 'free';
}

const finiteOrNull = (limit: number) => (Number.isFinite(limit) ? limit : null);

export async function createGroupWithinPlan(db: Database, ownerId: string, name: string) {
  const plan = await planOf(db, ownerId);
  const ids = { groupId: newId(), memberId: newId() };
  const outcome = await insertGroup(db, {
    ...ids,
    name,
    ownerId,
    maxOwned: finiteOrNull(groupLimits(plan).maxOwnedGroups),
  });
  if (outcome === 'gone') throw unauthorized('This account has been deleted');
  if (outcome === 'limit') {
    throw limitReached('group_limit', 'Free accounts can run one group. Upgrade for more.');
  }

  const [row] = await db
    .select({ group: groups, member: groupMembers })
    .from(groupMembers)
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(eq(groupMembers.id, ids.memberId));
  return { group: { ...row!.group, ownerPlan: plan }, member: row!.member };
}

/** True when a seat was newly taken; someone already in walks straight through. */
export async function joinWithinPlan(
  db: Database,
  groupId: string,
  userId: string,
  role: GroupRole,
): Promise<boolean> {
  const plan = await ownerPlanOf(db, groupId);
  const outcome = await insertMember(db, {
    memberId: newId(),
    groupId,
    userId,
    role,
    maxMembers: groupLimits(plan).maxMembers,
  });
  if (outcome === 'gone') throw notFound('That group no longer exists');
  if (outcome === 'full') {
    throw limitReached('member_limit', 'This group is full. Ask its owner to make room.');
  }
  return outcome === 'joined';
}

export interface InviteDraft {
  id: string;
  email: string;
  role: GroupRole;
  tokenHash: string;
  expiresAt: Date;
}

/** Pending invitations hold seats; a resend replaces its old one, but still counts towards the daily caps. */
export async function inviteWithinPlan(
  db: Database,
  group: { id: string; ownerId: string },
  draft: InviteDraft,
) {
  const plan = await planOf(db, group.ownerId);
  const maxMembers = groupLimits(plan).maxMembers;
  const outcome = await insertInvite(db, {
    inviteId: draft.id,
    groupId: group.id,
    email: draft.email,
    role: draft.role,
    tokenHash: draft.tokenHash,
    senderId: group.ownerId,
    expiresAt: draft.expiresAt,
    maxMembers,
    senderDaily: INVITE_QUOTA.perSenderPerDay,
    recipientDaily: INVITE_QUOTA.perRecipientPerDay,
  });
  if (outcome === 'full') throw limitReached('member_limit', `This group is full (${maxMembers} people).`);
  if (outcome === 'sender_limit') {
    throw tooManyInvites('You have sent a lot of invitations today. Please try again tomorrow.');
  }
  if (outcome === 'recipient_limit') {
    throw tooManyInvites('That address has had enough invitations for today. Please try again tomorrow.');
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
