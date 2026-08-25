import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { ReminderAnchor } from '@scheduler/core';
import { boolean, syncColumns } from './columns';
import { scheduleRules } from './rules';

export const reminders = sqliteTable(
  'reminders',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => scheduleRules.id),
    anchor: text('anchor').$type<ReminderAnchor>().notNull().default('start'),
    offsetMin: integer('offset_min').notNull(),
    enabled: boolean('enabled'),
    ...syncColumns,
  },
  (table) => [index('reminders_rule_idx').on(table.ruleId)],
);

export type ReminderRow = typeof reminders.$inferSelect;
export type ReminderInsert = typeof reminders.$inferInsert;
