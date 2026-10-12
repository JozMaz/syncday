import { timestamp } from 'drizzle-orm/pg-core';

/** Mirrors the client tables; deletes are tombstones so sync can replicate them. */
export const syncColumns = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
};

/**
 * For rows devices push. `updatedAt` is the server's clock and drives the pull
 * cursor; the device's own edit time only decides which of two writes wins, so
 * a wrong or hostile clock can never hide a row from anyone's pull.
 */
export const pushedColumns = {
  ...syncColumns,
  clientUpdatedAt: timestamp('client_updated_at', { withTimezone: true }).notNull().defaultNow(),
};
