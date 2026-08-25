import { integer, text } from 'drizzle-orm/sqlite-core';

export type SyncStatus = 'pending' | 'synced';

/**
 * Every synced table carries these. Deletes are always tombstones — a hard
 * DELETE would let another device resurrect the row on its next push.
 */
export const syncColumns = {
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  deletedAt: text('deleted_at'),
  syncStatus: text('sync_status').$type<SyncStatus>().notNull().default('pending'),
};

/**
 * Tables the server owns outright. They arrive through pull and are never sent
 * back, so they carry no `syncStatus` — there is no such thing as a local edit
 * waiting to go out.
 */
export const mirrorColumns = {
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  deletedAt: text('deleted_at'),
};

/**
 * What makes a row shareable. `groupId` is null for a personal row; `authorId`
 * is who created it and survives edits by other members.
 */
export const sharedColumns = {
  groupId: text('group_id'),
  authorId: text('author_id'),
};

export const boolean = (name: string) =>
  integer(name, { mode: 'boolean' }).notNull().default(false);
