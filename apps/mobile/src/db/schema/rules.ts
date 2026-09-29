import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { DetailScope, Frequency, Priority } from '@scheduler/core';
import { sharedColumns, syncColumns } from './columns';
import { activities } from './activities';

export const scheduleRules = sqliteTable(
  'schedule_rules',
  {
    id: text('id').primaryKey(),
    activityId: text('activity_id')
      .notNull()
      .references(() => activities.id),
    title: text('title'),
    notes: text('notes'),
    startMinute: integer('start_minute').notNull(),
    durationMin: integer('duration_min').notNull(),
    freq: text('freq').$type<Frequency>().notNull().default('none'),
    detailScope: text('detail_scope').$type<DetailScope>().notNull().default('series'),
    interval: integer('interval').notNull().default(1),
    byWeekday: integer('by_weekday'),
    byMonthDay: integer('by_month_day'),
    startDate: text('start_date').notNull(),
    untilDate: text('until_date'),
    priority: text('priority').$type<Priority>().notNull().default('none'),
    assigneeId: text('assignee_id'),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [
    index('rules_activity_idx').on(table.activityId),
    index('rules_window_idx').on(table.startDate, table.untilDate),
  ],
);

export type ScheduleRuleRow = typeof scheduleRules.$inferSelect;
export type ScheduleRuleInsert = typeof scheduleRules.$inferInsert;
