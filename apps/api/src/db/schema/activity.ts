import { date, integer, pgTable } from 'drizzle-orm/pg-core';

/** How many people opened the app each UTC day: a count, never who they were. */
export const dailyActivity = pgTable('daily_activity', {
  day: date('day', { mode: 'string' }).primaryKey(),
  users: integer('users').notNull().default(0),
});
