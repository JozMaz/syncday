import { PRIVATE_TABLES, SHARED_TABLES } from '../db/syncTables';

export const TABLES = { ...SHARED_TABLES, ...PRIVATE_TABLES };

export type TableName = keyof typeof TABLES;
export type SharedTableName = keyof typeof SHARED_TABLES;

export const TABLE_NAMES = Object.keys(TABLES) as TableName[];
const SHARED_NAMES = Object.keys(SHARED_TABLES) as SharedTableName[];

export const isShared = (name: TableName): name is SharedTableName =>
  (SHARED_NAMES as string[]).includes(name);

/** A pushed row once it has passed validation; timestamps are real dates by then. */
export interface IncomingRow extends Record<string, unknown> {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * A stored row as devices see it. Devices merge by the same edit time the
 * server's last-write-wins compares, so the two never disagree about which
 * write is newer; the server's own clock stays behind the pull cursor.
 */
export const forDevice = <T extends { updatedAt: Date; clientUpdatedAt: Date }>({
  clientUpdatedAt,
  updatedAt: _,
  ...row
}: T) => ({ ...row, updatedAt: clientUpdatedAt });
