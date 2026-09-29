import type { OverrideStatus, Priority } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import { occurrenceOverrides } from '../schema';

export interface OverridePatch {
  startMinute?: number | null;
  durationMin?: number | null;
  activityId?: string | null;
  title?: string | null;
  notes?: string | null;
  priority?: Priority | null;
}

const forOccurrence = (ruleId: string, occurrenceDate: string) =>
  and(
    eq(occurrenceOverrides.ruleId, ruleId),
    eq(occurrenceOverrides.occurrenceDate, occurrenceDate),
  );

async function upsert(
  ruleId: string,
  occurrenceDate: string,
  status: OverrideStatus,
  patch: OverridePatch,
) {
  const [existing] = await db
    .select({ id: occurrenceOverrides.id })
    .from(occurrenceOverrides)
    .where(forOccurrence(ruleId, occurrenceDate))
    .limit(1);

  if (existing) {
    await db
      .update(occurrenceOverrides)
      .set(touched({ ...patch, status, deletedAt: null }))
      .where(eq(occurrenceOverrides.id, existing.id));
    return existing.id;
  }

  const [row] = await db
    .insert(occurrenceOverrides)
    .values(
      created({
        ruleId,
        occurrenceDate,
        status,
        startMinute: patch.startMinute ?? null,
        durationMin: patch.durationMin ?? null,
        activityId: patch.activityId ?? null,
        title: patch.title ?? null,
        notes: patch.notes ?? null,
        priority: patch.priority ?? null,
      }),
    )
    .returning({ id: occurrenceOverrides.id });
  return row!.id;
}

export function modifyOccurrence(ruleId: string, date: string, patch: OverridePatch) {
  return upsert(ruleId, date, 'modified', patch);
}

export function cancelOccurrence(ruleId: string, date: string) {
  return upsert(ruleId, date, 'cancelled', {});
}

export async function restoreOccurrence(ruleId: string, date: string) {
  await db.update(occurrenceOverrides).set(tombstoned()).where(forOccurrence(ruleId, date));
}

export async function getOverrideNotes(ruleId: string, date: string) {
  const [row] = await db
    .select({ notes: occurrenceOverrides.notes })
    .from(occurrenceOverrides)
    .where(and(forOccurrence(ruleId, date), isNull(occurrenceOverrides.deletedAt)))
    .limit(1);
  return row?.notes ?? null;
}
