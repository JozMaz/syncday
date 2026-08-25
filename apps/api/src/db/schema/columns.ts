import { timestamp } from 'drizzle-orm/pg-core';

/** Mirrors the client tables; deletes are tombstones so sync can replicate them. */
export const syncColumns = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
};
