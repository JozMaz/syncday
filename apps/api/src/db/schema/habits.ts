import { boolean, index, integer, pgTable, text } from 'drizzle-orm/pg-core';
import type { ColorKey, HabitKind, HabitUnit } from '@syncday/core';
import { pushedColumns } from './columns';
import { groups } from './groups';
import { users } from './users';

const owner = () =>
  text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

/** Same meaning as on events: null for a personal row, set for one shared with a group. */
const shared = () => ({
  groupId: text('group_id').references(() => groups.id, { onDelete: 'cascade' }),
  authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
});

export const habits = pgTable(
  'habits',
  {
    id: text('id').primaryKey(),
    userId: owner(),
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
    isArchived: boolean('is_archived').notNull().default(false),
    assigneeId: text('assignee_id'),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('habits_user_updated_idx').on(table.userId, table.updatedAt),
    index('habits_group_updated_idx').on(table.groupId, table.updatedAt),
  ],
);

export const habitLogs = pgTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    habitId: text('habit_id').notNull(),
    date: text('date').notNull(),
    amount: integer('amount').notNull(),
    minute: integer('minute').notNull(),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('habit_logs_user_updated_idx').on(table.userId, table.updatedAt),
    index('habit_logs_group_updated_idx').on(table.groupId, table.updatedAt),
    index('habit_logs_habit_date_idx').on(table.habitId, table.date),
  ],
);

/** Finished focus sessions, for the weekly review. */
export const focusSessions = pgTable(
  'focus_sessions',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    activityId: text('activity_id'),
    ruleId: text('rule_id'),
    date: text('date').notNull(),
    startedAt: text('started_at').notNull(),
    minutes: integer('minutes').notNull(),
    ...pushedColumns,
  },
  (table) => [index('focus_sessions_user_updated_idx').on(table.userId, table.updatedAt)],
);
