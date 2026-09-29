import type { MarkOutcome, OccurrenceMark } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import { occurrenceMarks, type OccurrenceMarkRow } from '../schema';

export const activeMarksQuery = db
  .select()
  .from(occurrenceMarks)
  .where(isNull(occurrenceMarks.deletedAt));

export function toMark(row: OccurrenceMarkRow): OccurrenceMark {
  return {
    id: row.id,
    ruleId: row.ruleId,
    occurrenceDate: row.occurrenceDate,
    outcome: row.outcome,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

const forOccurrence = (ruleId: string, occurrenceDate: string) =>
  and(eq(occurrenceMarks.ruleId, ruleId), eq(occurrenceMarks.occurrenceDate, occurrenceDate));

export async function markOccurrence(ruleId: string, occurrenceDate: string, outcome: MarkOutcome) {
  const [existing] = await db
    .select({ id: occurrenceMarks.id })
    .from(occurrenceMarks)
    .where(forOccurrence(ruleId, occurrenceDate))
    .limit(1);

  if (existing) {
    await db
      .update(occurrenceMarks)
      .set(touched({ outcome, deletedAt: null }))
      .where(forOccurrence(ruleId, occurrenceDate));
    return;
  }

  await db.insert(occurrenceMarks).values(created({ ruleId, occurrenceDate, outcome }));
}

export async function clearMark(ruleId: string, occurrenceDate: string) {
  await db.update(occurrenceMarks).set(tombstoned()).where(forOccurrence(ruleId, occurrenceDate));
}
