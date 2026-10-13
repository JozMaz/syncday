import type { Plan } from '../domain';
import { isPro } from '../entitlements';

export type GroupLimitCode = 'group_limit' | 'member_limit';

export interface GroupLimits {
  maxOwnedGroups: number;
  /** Includes the owner. */
  maxMembers: number;
}

const FREE: GroupLimits = { maxOwnedGroups: 1, maxMembers: 3 };
/** Room for a family; a team or a club grows into Team. */
const PRO: GroupLimits = { maxOwnedGroups: Number.POSITIVE_INFINITY, maxMembers: 8 };
const TEAM: GroupLimits = { maxOwnedGroups: Number.POSITIVE_INFINITY, maxMembers: 50 };

/** Always the owner's plan: joining a group is free, running one is what is paid for. */
export function groupLimits(plan: Plan): GroupLimits {
  if (plan === 'team') return TEAM;
  return isPro(plan) ? PRO : FREE;
}

export interface Seats {
  /** Active members, the owner included. */
  members: number;
  /** Invitations still waiting for an answer; each holds a seat. */
  pending: number;
}

export function seatsLeft(plan: Plan, seats: Seats): number {
  return Math.max(0, groupLimits(plan).maxMembers - seats.members - seats.pending);
}

export function canCreateGroup(plan: Plan, ownedCount: number): boolean {
  return ownedCount < groupLimits(plan).maxOwnedGroups;
}

export function canInvite(plan: Plan, seats: Seats): boolean {
  return seatsLeft(plan, seats) > 0;
}

/** Pending seats are left out: the invitation being accepted already held one of them. */
export function canJoin(plan: Plan, members: number): boolean {
  return members < groupLimits(plan).maxMembers;
}
