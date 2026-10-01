import type { Group, GroupMember, Profile } from '@scheduler/core';
import { and, eq, inArray, isNotNull, isNull, notInArray } from 'drizzle-orm';
import { db } from '../client';
import {
  activities,
  checklistItems,
  eventResponses,
  groupMembers,
  groupNotes,
  groups,
  habitLogs,
  habits,
  localState,
  occurrenceOverrides,
  profiles,
  reminders,
  scheduleRules,
  userSettings,
  type GroupMemberRow,
  type GroupRow,
  type ProfileRow,
} from '../schema';

export const activeGroupsQuery = db.select().from(groups).where(isNull(groups.deletedAt));

export const activeGroupMembersQuery = db
  .select()
  .from(groupMembers)
  .where(isNull(groupMembers.deletedAt));

export const profilesQuery = db.select().from(profiles);

export function toGroup(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    ownerId: row.ownerId,
    eventPolicy: row.eventPolicy,
    ownerPlan: row.ownerPlan,
    workFrom: row.workFrom,
    workTo: row.workTo,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export function toGroupMember(row: GroupMemberRow): GroupMember {
  return {
    id: row.id,
    groupId: row.groupId,
    userId: row.userId,
    role: row.role,
    shareBusy: row.shareBusy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    avatarUrl: row.avatarUrl,
    color: row.color,
    updatedAt: row.updatedAt,
  };
}

/** Every table whose rows disappear along with the group they belong to. */
const SHARED_CONTENT = [
  activities,
  scheduleRules,
  occurrenceOverrides,
  checklistItems,
  habits,
  habitLogs,
  eventResponses,
  groupNotes,
] as const;

/**
 * Drops everything belonging to a group the account is no longer in. These rows
 * are the server's to tombstone, not ours, so locally they are simply removed —
 * a tombstone would be pushed back and rejected.
 */
export async function purgeLeftGroups(groupIds: readonly string[]) {
  await db.transaction(async (tx) => {
    for (const table of SHARED_CONTENT) {
      await tx
        .delete(table)
        .where(
          groupIds.length > 0
            ? and(isNotNull(table.groupId), notInArray(table.groupId, groupIds as string[]))
            : isNotNull(table.groupId),
        );
    }

    await tx
      .delete(groupMembers)
      .where(
        groupIds.length > 0
          ? notInArray(groupMembers.groupId, groupIds as string[])
          : undefined,
      );

    await tx
      .delete(groups)
      .where(groupIds.length > 0 ? notInArray(groups.id, groupIds as string[]) : undefined);
  });
}

export async function listGroupIds(): Promise<string[]> {
  const rows = await db.select({ id: groups.id }).from(groups).where(isNull(groups.deletedAt));
  return rows.map((row) => row.id);
}

/** Wipes every trace of the previous account before another one signs in. */
export async function clearMirroredData() {
  await db.transaction(async (tx) => {
    await tx.delete(profiles);
    await tx.delete(groupMembers);
    await tx.delete(groups);
  });
}

export async function activitiesInGroups(groupIds: readonly string[]) {
  if (groupIds.length === 0) return [];
  return db
    .select()
    .from(activities)
    .where(and(inArray(activities.groupId, groupIds as string[]), isNull(activities.deletedAt)));
}

export async function getGroup(id: string): Promise<Group | null> {
  const [row] = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
  return row ? toGroup(row) : null;
}

/**
 * Empties every local table. Used when a different account signs in on the same
 * device: the schedule that is already here belongs to somebody else, and
 * pushing edits to it would only be refused by the server anyway.
 */
export async function wipeLocalData() {
  await db.transaction(async (tx) => {
    await tx.delete(checklistItems);
    await tx.delete(occurrenceOverrides);
    await tx.delete(reminders);
    await tx.delete(scheduleRules);
    await tx.delete(activities);
    await tx.delete(userSettings);
    await tx.delete(profiles);
    await tx.delete(groupMembers);
    await tx.delete(groups);
    await tx.delete(localState);
  });
}

/**
 * Puts a group and the caller's membership into the mirror straight away.
 *
 * The mirror is normally filled by a pull, but a round already in flight would
 * not include a group created a moment ago — and the screen that opens next
 * reads the mirror, so it would find nothing there.
 */
export async function mirrorGroup(group: Group, member: GroupMember) {
  await db.transaction(async (tx) => {
    await tx.insert(groups).values(group).onConflictDoUpdate({ target: groups.id, set: group });
    await tx
      .insert(groupMembers)
      .values(member)
      .onConflictDoUpdate({ target: groupMembers.id, set: member });
  });
}

/**
 * Drops one group the account has just deleted or left, straight away. The
 * next pull would do the same through `purgeLeftGroups`, but the screen should
 * not have to wait on the network to show the group gone.
 */
export async function forgetGroup(groupId: string) {
  await db.transaction(async (tx) => {
    for (const table of SHARED_CONTENT) {
      await tx.delete(table).where(eq(table.groupId, groupId));
    }
    await tx.delete(groupMembers).where(eq(groupMembers.groupId, groupId));
    await tx.delete(groups).where(eq(groups.id, groupId));
  });
}
