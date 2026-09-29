import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { MarkOutcome } from '@scheduler/core';
import { syncColumns } from './columns';

/**
 * No foreign key to the rule: a pull can bring a mark before its event, and a
 * group event can be purged while the member's own mark on it remains. Not
 * unique either: two offline devices can each mark the same occurrence, and
 * the newer one wins when read.
 */
export const occurrenceMarks = sqliteTable(
  'occurrence_marks',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date').notNull(),
    outcome: text('outcome').$type<MarkOutcome>().notNull(),
    ...syncColumns,
  },
  (table) => [index('marks_occurrence_idx').on(table.ruleId, table.occurrenceDate)],
);

export type OccurrenceMarkRow = typeof occurrenceMarks.$inferSelect;
