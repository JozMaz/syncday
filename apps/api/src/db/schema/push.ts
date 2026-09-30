import { index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { users } from './users';

export type PushPlatform = 'ios' | 'android';

/**
 * Expo push tokens, one per installed app. A token names a device rather than
 * a person, so it is unique on its own and moves when another account signs in.
 */
export const pushTokens = pgTable(
  'push_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull(),
    platform: text('platform').$type<PushPlatform>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('push_tokens_token_idx').on(table.token),
    index('push_tokens_user_idx').on(table.userId),
  ],
);

export type PushTokenRow = typeof pushTokens.$inferSelect;
