import type { HabitLog, LocalDate } from '@scheduler/core';
import { and, desc, eq, gte, isNull, or } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned } from '../mutation';
import { habitLogs, habits, type HabitLogRow } from '../schema';

export const habitLogsSinceQuery = (since: LocalDate) =>
  db
    .select()
    .from(habitLogs)
    .where(and(isNull(habitLogs.deletedAt), gte(habitLogs.date, since)));

export function toHabitLog(row: HabitLogRow): HabitLog {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    amount: row.amount,
    minute: row.minute,
    groupId: row.groupId,
    authorId: row.authorId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

/** The log goes to the habit's group, so the people who set it can see progress. */
export async function logHabit(
  habit: { id: string; groupId: string | null },
  date: LocalDate,
  minute: number,
  amount: number,
) {
  await db
    .insert(habitLogs)
    .values(created({ habitId: habit.id, groupId: habit.groupId, date, minute, amount }));
}

/** Takes back the most recent log of the day; a no-op when there is none. */
export async function undoLastLog(habitId: string, date: LocalDate, viewerId: string | null) {
  const [last] = await db
    .select({ id: habitLogs.id })
    .from(habitLogs)
    .where(
      and(
        eq(habitLogs.habitId, habitId),
        eq(habitLogs.date, date),
        isNull(habitLogs.deletedAt),
        viewerId
          ? or(isNull(habitLogs.authorId), eq(habitLogs.authorId, viewerId))
          : isNull(habitLogs.authorId),
      ),
    )
    .orderBy(desc(habitLogs.createdAt))
    .limit(1);
  if (last) await db.update(habitLogs).set(tombstoned()).where(eq(habitLogs.id, last.id));
}

export async function findHabit(id: string) {
  const [row] = await db
    .select({ id: habits.id, groupId: habits.groupId })
    .from(habits)
    .where(eq(habits.id, id))
    .limit(1);
  return row ?? null;
}
