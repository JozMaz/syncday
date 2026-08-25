import type { Id } from '../domain/common';
import type { EventPolicy, GroupRole } from './types';

/** A viewer's standing in one group: the policy it runs under and their role. */
export interface GroupAccess {
  groupId: Id;
  policy: EventPolicy;
  role: GroupRole;
}

/** Looks up the viewer's standing, or undefined when they are not a member. */
export type AccessLookup = (groupId: Id) => GroupAccess | undefined;

export function accessLookup(entries: readonly GroupAccess[]): AccessLookup {
  const byId = new Map(entries.map((entry) => [entry.groupId, entry]));
  return (groupId) => byId.get(groupId);
}

/**
 * Whether this person may add or change events in the group. The owner always
 * may — a group whose owner locked themselves out would need a support ticket
 * to fix.
 */
export function canWriteEvents(access: GroupAccess | undefined): boolean {
  if (!access) return false;
  if (access.role === 'owner') return true;

  switch (access.policy) {
    case 'owner':
      return false;
    case 'editors':
      return access.role === 'editor';
    case 'everyone':
      return true;
  }
}

/** Renaming, changing the policy, inviting and removing people are owner-only. */
export function canManageGroup(access: GroupAccess | undefined): boolean {
  return access?.role === 'owner';
}

/**
 * Anything that syncs and can belong to a group. Personal rows carry a null
 * `groupId`; `authorId` is null only for rows created before the account
 * existed, which are by definition the viewer's own.
 */
export interface SharedRow {
  groupId: Id | null;
  authorId: Id | null;
}

/**
 * The single edit decision, used by the app to hide controls and by the server
 * to reject writes. Both sides asking the same function is what keeps the two
 * from drifting apart.
 */
export function canEditShared(row: SharedRow, viewerId: Id, access: AccessLookup): boolean {
  if (!row.groupId) return row.authorId === null || row.authorId === viewerId;
  return canWriteEvents(access(row.groupId));
}

/**
 * Moving an event between personal and a group, or between groups. Needs the
 * right to edit it where it is now *and* the right to write where it is going,
 * so nobody can push an event into a group they only read.
 */
export function canMoveShared(
  row: SharedRow,
  target: Id | null,
  viewerId: Id,
  access: AccessLookup,
): boolean {
  if (!canEditShared(row, viewerId, access)) return false;
  if (target === row.groupId) return true;
  return target === null ? true : canWriteEvents(access(target));
}

const POLICY_SUMMARY: Record<EventPolicy, string> = {
  owner: 'Only the owner can add events',
  editors: 'The owner and chosen members can add events',
  everyone: 'Everyone can add events',
};

export function policySummary(policy: EventPolicy): string {
  return POLICY_SUMMARY[policy];
}

export interface AccessDescription {
  canWrite: boolean;
  canManage: boolean;
  summary: string;
}

export function describeAccess(access: GroupAccess | undefined): AccessDescription {
  const canWrite = canWriteEvents(access);
  return {
    canWrite,
    canManage: canManageGroup(access),
    summary: canWrite ? 'You can add and edit events' : 'You can view events',
  };
}
