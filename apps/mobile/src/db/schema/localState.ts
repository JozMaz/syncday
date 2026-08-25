import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Bookkeeping that belongs to the data rather than to the install, so it
 * survives what clearing app storage does not. Never synced.
 */
export const localState = sqliteTable('local_state', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type LocalStateRow = typeof localState.$inferSelect;
