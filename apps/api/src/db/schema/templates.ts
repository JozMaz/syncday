import { index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import type { Priority } from '@syncday/core';
import { pushedColumns } from './columns';
import { users } from './users';

/** One plan in a day template, without a date. */
export interface DayTemplateItem {
  activityId: string;
  title: string | null;
  startMinute: number;
  durationMin: number;
  priority: Priority;
  groupId: string | null;
}

/** Days worth repeating, laid onto another day in one go. Private to their owner. */
export const dayTemplates = pgTable(
  'day_templates',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    items: jsonb('items').$type<DayTemplateItem[]>().notNull(),
    ...pushedColumns,
  },
  (table) => [index('day_templates_user_updated_idx').on(table.userId, table.updatedAt)],
);
