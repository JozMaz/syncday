import { ACTIVITY_PRESETS, findEquivalentActivity, type Activity } from '@scheduler/core';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import { activities, type ActivityRow } from '../schema';

export const activeActivitiesQuery = db
  .select()
  .from(activities)
  .where(isNull(activities.deletedAt))
  .orderBy(asc(activities.sortOrder), asc(activities.name));

export function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    color: row.color,
    defaultDurationMin: row.defaultDurationMin,
    sortOrder: row.sortOrder,
    isArchived: row.isArchived,
    groupId: row.groupId,
    authorId: row.authorId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export type ActivityDraft = Pick<
  Activity,
  'name' | 'symbol' | 'color' | 'defaultDurationMin'
> & { sortOrder?: number; groupId?: string | null };

export async function createActivity(draft: ActivityDraft) {
  const [row] = await db
    .insert(activities)
    .values(
      created({
        ...draft,
        sortOrder: draft.sortOrder ?? 0,
        isArchived: false,
        groupId: draft.groupId ?? null,
      }),
    )
    .returning();
  return row;
}

export async function updateActivity(id: string, patch: Partial<ActivityDraft>) {
  await db.update(activities).set(touched(patch)).where(eq(activities.id, id));
}

export async function setActivityArchived(id: string, isArchived: boolean) {
  await db.update(activities).set(touched({ isArchived })).where(eq(activities.id, id));
}

export async function deleteActivity(id: string) {
  await db.update(activities).set(tombstoned()).where(eq(activities.id, id));
}

export async function reorderActivities(orderedIds: string[]) {
  await db.transaction(async (tx) => {
    for (const [index, id] of orderedIds.entries()) {
      await tx.update(activities).set(touched({ sortOrder: index })).where(eq(activities.id, id));
    }
  });
}

export async function seedDefaultActivities() {
  const existing = await db.select({ id: activities.id }).from(activities).limit(1);
  if (existing.length > 0) return;

  await db.insert(activities).values(
    ACTIVITY_PRESETS.map((preset, index) =>
      created({ ...preset, sortOrder: index, isArchived: false }),
    ),
  );
}

/**
 * Makes sure the activity behind a group event exists inside that group, so
 * every member can resolve its name, icon and colour. Reuses a matching one
 * rather than adding another copy.
 */
export async function ensureActivityInGroup(
  activityId: string,
  groupId: string | null,
): Promise<string> {
  if (!groupId) return activityId;

  const [row] = await db.select().from(activities).where(eq(activities.id, activityId)).limit(1);
  if (!row) return activityId;
  if (row.groupId === groupId) return activityId;

  const inGroup = await db
    .select()
    .from(activities)
    .where(and(eq(activities.groupId, groupId), isNull(activities.deletedAt)));

  const match = findEquivalentActivity(inGroup.map(toActivity), row);
  if (match) return match.id;

  const copy = await createActivity({
    name: row.name,
    symbol: row.symbol,
    color: row.color,
    defaultDurationMin: row.defaultDurationMin,
    sortOrder: row.sortOrder,
    groupId,
  });

  return copy?.id ?? activityId;
}
