import type { Habit, HabitAudience, HabitDraft } from '@scheduler/core';
import { asc, eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import { habits, type HabitRow } from '../schema';

export const activeHabitsQuery = db
  .select()
  .from(habits)
  .where(isNull(habits.deletedAt))
  .orderBy(asc(habits.sortOrder), asc(habits.createdAt));

export function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    color: row.color,
    kind: row.kind,
    unit: row.unit,
    target: row.target,
    step: row.step,
    byWeekday: row.byWeekday,
    remindEveryMin: row.remindEveryMin,
    windowFrom: row.windowFrom,
    windowTo: row.windowTo,
    sortOrder: row.sortOrder,
    isArchived: row.isArchived,
    groupId: row.groupId,
    authorId: row.authorId,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

/** `authorId` is left to the server, which stamps it from the signed-in account. */
export async function createHabit(draft: HabitDraft, audience: HabitAudience, sortOrder: number) {
  const [row] = await db
    .insert(habits)
    .values(created({ ...draft, ...audience, sortOrder, isArchived: false }))
    .returning();
  return row;
}

export async function updateHabit(id: string, patch: Partial<HabitDraft & HabitAudience>) {
  await db.update(habits).set(touched(patch)).where(eq(habits.id, id));
}

export async function deleteHabit(id: string) {
  await db.update(habits).set(tombstoned()).where(eq(habits.id, id));
}
