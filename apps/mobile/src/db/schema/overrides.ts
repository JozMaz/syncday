import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { OverrideStatus, Priority } from '@scheduler/core';
import { sharedColumns, syncColumns } from './columns';
import { scheduleRules } from './rules';

export const occurrenceOverrides = sqliteTable(
  'occurrence_overrides',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => scheduleRules.id),
    occurrenceDate: text('occurrence_date').notNull(),
    status: text('status').$type<OverrideStatus>().notNull(),
    startMinute: integer('start_minute'),
    durationMin: integer('duration_min'),
    activityId: text('activity_id'),
    title: text('title'),
    notes: text('notes'),
    priority: text('priority').$type<Priority>(),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [uniqueIndex('overrides_occurrence_idx').on(table.ruleId, table.occurrenceDate)],
);

export type OccurrenceOverrideRow = typeof occurrenceOverrides.$inferSelect;
export type OccurrenceOverrideInsert = typeof occurrenceOverrides.$inferInsert;
