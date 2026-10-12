import type { Id, SyncMeta } from './common';
import { overrideKey } from './override';
import type { LocalDate } from '../time';

export const MARK_OUTCOMES = ['done', 'skipped'] as const;

export type MarkOutcome = (typeof MARK_OUTCOMES)[number];

/**
 * How one occurrence went, for the account that marked it. Private rather than
 * an override: ticking off a shared event must not tick it off for the group.
 */
export interface OccurrenceMark extends SyncMeta {
  id: Id;
  ruleId: Id;
  occurrenceDate: LocalDate;
  outcome: MarkOutcome;
}

export type MarkIndex = ReadonlyMap<string, MarkOutcome>;

/** Two devices can mark the same occurrence offline; the later mark wins. */
export function indexMarks(marks: readonly OccurrenceMark[]): MarkIndex {
  const newest = new Map<string, OccurrenceMark>();
  for (const mark of marks) {
    const key = overrideKey(mark.ruleId, mark.occurrenceDate);
    const current = newest.get(key);
    if (!current || mark.updatedAt > current.updatedAt) newest.set(key, mark);
  }

  const index = new Map<string, MarkOutcome>();
  for (const [key, mark] of newest) if (!mark.deletedAt) index.set(key, mark.outcome);
  return index;
}

export function markOf(index: MarkIndex, ruleId: Id, occurrenceDate: LocalDate) {
  return index.get(overrideKey(ruleId, occurrenceDate)) ?? null;
}
