import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sharedColumns, syncColumns } from './columns';
import { scheduleRules } from './rules';

export const checklistItems = sqliteTable(
  'checklist_items',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => scheduleRules.id),
    occurrenceDate: text('occurrence_date'),
    text: text('text').notNull(),
    doneOn: text('done_on'),
    sortOrder: integer('sort_order').notNull().default(0),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [index('checklist_scope_idx').on(table.ruleId, table.occurrenceDate)],
);

export type ChecklistItemRow = typeof checklistItems.$inferSelect;
