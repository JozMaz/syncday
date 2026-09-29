import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { RsvpAnswer } from '@scheduler/core';
import { sharedColumns, syncColumns } from './columns';

export const eventResponses = sqliteTable(
  'event_responses',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date').notNull(),
    answer: text('answer').$type<RsvpAnswer>().notNull(),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [index('responses_occurrence_idx').on(table.ruleId, table.occurrenceDate)],
);

export const groupNotes = sqliteTable('group_notes', {
  id: text('id').primaryKey(),
  text: text('text').notNull(),
  ...sharedColumns,
  ...syncColumns,
});

export type EventResponseRow = typeof eventResponses.$inferSelect;
export type GroupNoteRow = typeof groupNotes.$inferSelect;
