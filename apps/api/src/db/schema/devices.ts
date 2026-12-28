import { index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { users } from './users';

export type DevicePlatform = 'ios' | 'android';

/**
 * The phones someone uses the app on, as the app describes itself on a pull,
 * for the admin. `model` is empty when an older build only gave its system.
 */
export const userDevices = pgTable(
  'user_devices',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    platform: text('platform').$type<DevicePlatform>().notNull(),
    model: text('model').notNull().default(''),
    osVersion: text('os_version'),
    appVersion: text('app_version'),
    appBuild: text('app_build'),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('user_devices_user_model_idx').on(table.userId, table.platform, table.model),
    index('user_devices_seen_idx').on(table.userId, table.lastSeenAt),
  ],
);

export type UserDeviceRow = typeof userDevices.$inferSelect;
