import type { Id, Priority, SyncMeta } from './common';
import type { DurationMinutes, LocalDate, Minutes } from '../time';

export const OVERRIDE_STATUSES = ['modified', 'cancelled'] as const;

export type OverrideStatus = (typeof OVERRIDE_STATUSES)[number];

/**
 * `occurrenceDate` always refers to the rule's original anchor date. Moving an
 * occurrence to a different day is modelled as cancel + new one-off rule, which
 * keeps the lookup key unambiguous.
 */
export interface OccurrenceOverride extends SyncMeta {
  id: Id;
  ruleId: Id;
  occurrenceDate: LocalDate;
  status: OverrideStatus;
  startMinute: Minutes | null;
  durationMin: DurationMinutes | null;
  activityId: Id | null;
  title: string | null;
  notes: string | null;
  /** Null inherits the rule's priority. */
  priority: Priority | null;
}

export function overrideKey(ruleId: Id, occurrenceDate: LocalDate): string {
  return `${ruleId}:${occurrenceDate}`;
}
