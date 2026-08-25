import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { ColorKey } from '@scheduler/core';
import { boolean, sharedColumns, syncColumns } from './columns';

export const activities = sqliteTable(
  'activities',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    symbol: text('symbol').notNull(),
    color: text('color').$type<ColorKey>().notNull(),
    defaultDurationMin: integer('default_duration_min').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isArchived: boolean('is_archived'),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [index('activities_sort_idx').on(table.sortOrder)],
);

export type ActivityRow = typeof activities.$inferSelect;
export type ActivityInsert = typeof activities.$inferInsert;
