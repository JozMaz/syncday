import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import type {
  ColorKey,
  DetailScope,
  Frequency,
  MarkOutcome,
  OverrideStatus,
  Priority,
  ReminderAnchor,
  RsvpAnswer,
  ThemeId,
  ThemeMode,
} from '@syncday/core';
import { pushedColumns } from './columns';
import { groups } from './groups';
import { users } from './users';

const owner = () =>
  text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

/**
 * What makes a row shareable. `groupId` is null for a personal row; `authorId`
 * survives edits by other members, so a card can always say who added it.
 * Deleting a group takes its content with it.
 */
const shared = () => ({
  groupId: text('group_id').references(() => groups.id, { onDelete: 'cascade' }),
  authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
});

export const activities = pgTable(
  'activities',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    name: text('name').notNull(),
    symbol: text('symbol').notNull(),
    color: text('color').$type<ColorKey>().notNull(),
    defaultDurationMin: integer('default_duration_min').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isArchived: boolean('is_archived').notNull().default(false),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('activities_user_updated_idx').on(table.userId, table.updatedAt),
    index('activities_group_updated_idx').on(table.groupId, table.updatedAt),
  ],
);

export const scheduleRules = pgTable(
  'schedule_rules',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    activityId: text('activity_id').notNull(),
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
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('rules_user_updated_idx').on(table.userId, table.updatedAt),
    index('rules_group_updated_idx').on(table.groupId, table.updatedAt),
  ],
);

export const occurrenceOverrides = pgTable(
  'occurrence_overrides',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date').notNull(),
    status: text('status').$type<OverrideStatus>().notNull(),
    startMinute: integer('start_minute'),
    durationMin: integer('duration_min'),
    activityId: text('activity_id'),
    title: text('title'),
    notes: text('notes'),
    priority: text('priority').$type<Priority>(),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    uniqueIndex('overrides_occurrence_idx').on(table.ruleId, table.occurrenceDate),
    index('overrides_user_updated_idx').on(table.userId, table.updatedAt),
    index('overrides_group_updated_idx').on(table.groupId, table.updatedAt),
  ],
);

export const reminders = pgTable(
  'reminders',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    ruleId: text('rule_id').notNull(),
    anchor: text('anchor').$type<ReminderAnchor>().notNull().default('start'),
    offsetMin: integer('offset_min').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    ...pushedColumns,
  },
  (table) => [index('reminders_user_updated_idx').on(table.userId, table.updatedAt)],
);

/** Private to the account that ticked it, so a shared event is not done for everyone. */
export const occurrenceMarks = pgTable(
  'occurrence_marks',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date').notNull(),
    outcome: text('outcome').$type<MarkOutcome>().notNull(),
    ...pushedColumns,
  },
  (table) => [
    index('marks_occurrence_idx').on(table.ruleId, table.occurrenceDate),
    index('marks_user_updated_idx').on(table.userId, table.updatedAt),
  ],
);

export const checklistItems = pgTable(
  'checklist_items',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date'),
    text: text('text').notNull(),
    doneOn: text('done_on'),
    sortOrder: integer('sort_order').notNull().default(0),
    /** Levels in from the list's edge, making the line a sub-task; null is the edge. */
    indent: integer('indent'),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('checklist_scope_idx').on(table.ruleId, table.occurrenceDate),
    index('checklist_user_updated_idx').on(table.userId, table.updatedAt),
    index('checklist_group_updated_idx').on(table.groupId, table.updatedAt),
  ],
);

export const userSettings = pgTable('user_settings', {
  id: text('id').primaryKey(),
  userId: owner(),
  themeMode: text('theme_mode').$type<ThemeMode>().notNull().default('system'),
  accentLight: text('accent_light').$type<ColorKey>().notNull().default('blue'),
  accentDark: text('accent_dark').$type<ColorKey>().notNull().default('indigo'),
  weekStart: integer('week_start').notNull().default(1),
  defaultReminders: jsonb('default_reminders')
    .$type<{ anchor: ReminderAnchor; offsetMin: number }[]>()
    .notNull(),
  quietHoursEnabled: boolean('quiet_hours_enabled').notNull().default(false),
  quietHoursFrom: integer('quiet_hours_from').notNull().default(1320),
  quietHoursTo: integer('quiet_hours_to').notNull().default(480),
  briefingMinute: integer('briefing_minute'),
  reviewMinute: integer('review_minute'),
  themeId: text('theme_id').$type<ThemeId>().notNull().default('default'),
  ...pushedColumns,
});

/** Going / maybe / no, one row per member per occurrence of a group event. */
export const eventResponses = pgTable(
  'event_responses',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    ruleId: text('rule_id').notNull(),
    occurrenceDate: text('occurrence_date').notNull(),
    answer: text('answer').$type<RsvpAnswer>().notNull(),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('responses_occurrence_idx').on(table.ruleId, table.occurrenceDate),
    index('responses_group_updated_idx').on(table.groupId, table.updatedAt),
    index('responses_user_updated_idx').on(table.userId, table.updatedAt),
  ],
);

/** Announcements pinned to a group by the people who run it. */
export const groupNotes = pgTable(
  'group_notes',
  {
    id: text('id').primaryKey(),
    userId: owner(),
    text: text('text').notNull(),
    ...shared(),
    ...pushedColumns,
  },
  (table) => [
    index('notes_group_updated_idx').on(table.groupId, table.updatedAt),
    index('notes_user_updated_idx').on(table.userId, table.updatedAt),
  ],
);
