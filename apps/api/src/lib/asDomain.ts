import type { OccurrenceOverride, ScheduleRule } from '@scheduler/core';
import type { occurrenceOverrides, scheduleRules } from '../db/schema';

type Stamped = { createdAt: Date; updatedAt: Date; deletedAt: Date | null };

function isoStamps<T extends Stamped>(row: T) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

/** Database rows in the shape the shared recurrence engine expects. */
export const asRule = (row: typeof scheduleRules.$inferSelect): ScheduleRule => isoStamps(row);
export const asOverride = (row: typeof occurrenceOverrides.$inferSelect): OccurrenceOverride =>
  isoStamps(row);
