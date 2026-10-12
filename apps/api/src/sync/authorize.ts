import { canMoveShared, canWriteEvents } from '@syncday/core';
import type { Membership } from '../lib/membership';
import type { IncomingRow } from './tables';

/** What the server already holds of a row, enough to decide who may change it. */
export interface Existing {
  userId: string;
  groupId: string | null;
  authorId: string | null;
  deletedAt: Date | null;
  ruleId?: string;
  occurrenceDate?: string;
}

/** Who a written row belongs to. Always set by the server, never taken from the device. */
export interface Ownership {
  userId: string;
  groupId?: string | null;
  authorId?: string | null;
}

export interface HabitTarget {
  groupId: string | null;
  assigneeId: string | null;
}

export interface RuleTarget {
  userId: string;
  groupId: string | null;
}

const groupOf = (row: IncomingRow) => (typeof row.groupId === 'string' ? row.groupId : null);

export function authorizePrivate(existing: Existing | undefined, userId: string): Ownership | null {
  if (existing && existing.userId !== userId) return null;
  return { userId };
}

/**
 * Events, activities, checklists, goals and notes. A personal row is only ever
 * its owner's, and only its owner may move it between personal and a group;
 * anyone with write access may edit a group row in place or delete it. The
 * original owner and author survive an edit by anyone else.
 */
export function authorizeShared(
  row: IncomingRow,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
): Ownership | null {
  const target = groupOf(row);

  if (!existing) {
    if (target && !canWriteEvents(membership.lookup(target))) return null;
    return { userId, authorId: userId, groupId: target };
  }

  if (existing.groupId === null && existing.userId !== userId) return null;
  if (target !== existing.groupId && existing.userId !== userId) return null;
  if (!canMoveShared(existing, target, userId, membership.lookup)) return null;
  return { userId: existing.userId, authorId: existing.authorId, groupId: target };
}

/**
 * An answer is the member's own: anyone in the group may give one, even where
 * only editors may add events, and nobody may answer for someone else.
 */
export function authorizeAnswer(
  row: IncomingRow,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
): Ownership | null {
  if (existing && existing.userId !== userId) return null;
  const groupId = groupOf(row);
  if (groupId && !membership.lookup(groupId)) return null;
  return { userId, authorId: userId, groupId };
}

/**
 * A log follows its habit into the group, whatever the device claims. Any
 * member may log, even where only editors may add events, but only against a
 * goal meant for them; and only its author can take a log back.
 */
export function authorizeLog(
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
  habit: HabitTarget | undefined,
): Ownership | null {
  if (existing && existing.userId !== userId) return null;
  const groupId = habit?.groupId ?? null;
  const stamped = { userId, authorId: userId, groupId };
  if (!groupId) return stamped;
  if (!membership.lookup(groupId)) return null;
  if (habit?.assigneeId && habit.assigneeId !== userId) return null;
  return stamped;
}

/**
 * Changing one occurrence is changing the event, so the rule decides: whoever
 * may edit a group event may override it, and a personal event's occurrences
 * are its owner's alone. The override lands wherever its rule lives.
 */
export function authorizeOverride(
  row: IncomingRow,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
  rule: RuleTarget | undefined,
): Ownership | null {
  if (!rule) return null;
  if (existing && (existing.ruleId !== row.ruleId || existing.occurrenceDate !== row.occurrenceDate)) {
    return null;
  }

  if (rule.groupId) {
    if (!canWriteEvents(membership.lookup(rule.groupId))) return null;
    return {
      userId: existing?.userId ?? userId,
      authorId: existing ? existing.authorId : userId,
      groupId: rule.groupId,
    };
  }

  if (rule.userId !== userId) return null;
  return { userId, authorId: existing?.authorId ?? userId, groupId: null };
}
