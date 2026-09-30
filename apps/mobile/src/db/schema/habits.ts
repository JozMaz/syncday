import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { ColorKey, HabitKind, HabitUnit } from '@scheduler/core';
import { boolean, sharedColumns, syncColumns } from './columns';

export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  color: text('color').$type<ColorKey>().notNull(),
  kind: text('kind').$type<HabitKind>().notNull(),
  unit: text('unit').$type<HabitUnit>().notNull(),
  target: integer('target').notNull(),
  step: integer('step').notNull(),
  byWeekday: integer('by_weekday'),
  remindEveryMin: integer('remind_every_min'),
  windowFrom: integer('window_from').notNull(),
  windowTo: integer('window_to').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isArchived: boolean('is_archived'),
  assigneeId: text('assignee_id'),
  ...sharedColumns,
  ...syncColumns,
});

/** No foreign key: a pull can bring logs before the habit they belong to. */
export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id').notNull(),
    date: text('date').notNull(),
    amount: integer('amount').notNull(),
    minute: integer('minute').notNull(),
    ...sharedColumns,
    ...syncColumns,
  },
  (table) => [index('habit_logs_habit_date_idx').on(table.habitId, table.date)],
);

export type HabitRow = typeof habits.$inferSelect;
export type HabitLogRow = typeof habitLogs.$inferSelect;

export const focusSessions = sqliteTable('focus_sessions', {
  id: text('id').primaryKey(),
  activityId: text('activity_id'),
  ruleId: text('rule_id'),
  date: text('date').notNull(),
  startedAt: text('started_at').notNull(),
  minutes: integer('minutes').notNull(),
  ...syncColumns,
});

export type FocusSessionRow = typeof focusSessions.$inferSelect;
