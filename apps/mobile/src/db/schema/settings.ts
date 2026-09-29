import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { ColorKey, ThemeId, ThemeMode, Weekday } from '@scheduler/core';
import { boolean, syncColumns } from './columns';

export const SETTINGS_ROW_ID = 'local';

export const userSettings = sqliteTable('user_settings', {
  id: text('id').primaryKey(),
  themeMode: text('theme_mode').$type<ThemeMode>().notNull().default('system'),
  accentLight: text('accent_light').$type<ColorKey>().notNull().default('blue'),
  accentDark: text('accent_dark').$type<ColorKey>().notNull().default('indigo'),
  weekStart: integer('week_start').$type<Weekday>().notNull().default(1),
  defaultReminders: text('default_reminders', { mode: 'json' })
    .$type<{ anchor: 'start' | 'end'; offsetMin: number }[]>()
    .notNull(),
  quietHoursEnabled: boolean('quiet_hours_enabled'),
  quietHoursFrom: integer('quiet_hours_from').notNull().default(1320),
  quietHoursTo: integer('quiet_hours_to').notNull().default(480),
  briefingMinute: integer('briefing_minute'),
  reviewMinute: integer('review_minute'),
  themeId: text('theme_id').$type<ThemeId>().notNull().default('default'),
  onboardedAt: text('onboarded_at'),
  ...syncColumns,
});

export type UserSettingsRow = typeof userSettings.$inferSelect;
