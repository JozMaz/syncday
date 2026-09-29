import { planMerge, type SyncRow } from '@scheduler/core';
import { inArray } from 'drizzle-orm';
import { db, purgeLeftGroups } from '@/db';
import { authedRequest } from './client';
import { readCursor, writeCursor } from './cursor';
import {
  MIRROR_TABLES,
  MIRROR_TABLE_NAMES,
  SYNC_TABLES,
  SYNC_TABLE_NAMES,
  stripServerColumns,
  type MirrorTableName,
  type SyncTableName,
} from './tables';

type Incoming = Record<string, unknown> & SyncRow;
type AnyTableName = SyncTableName | MirrorTableName;

interface PullResponse {
  cursor: string;
  /** A table was cut short; pull again from `cursor` for the rest. */
  hasMore?: boolean;
  /** Every group the account is still in, not a delta — see `purgeLeftGroups`. */
  groupIds: string[];
  changes: Partial<Record<AnyTableName, Incoming[]>>;
}

const tableFor = (name: AnyTableName) =>
  name in SYNC_TABLES
    ? SYNC_TABLES[name as SyncTableName]
    : MIRROR_TABLES[name as MirrorTableName];

async function localRowsFor(name: AnyTableName, ids: string[]): Promise<SyncRow[]> {
  if (ids.length === 0) return [];
  const table = tableFor(name);
  const rows = await db
    .select({ id: table.id, updatedAt: table.updatedAt })
    .from(table)
    .where(inArray(table.id, ids));
  return rows.map((row) => ({ ...row, deletedAt: null })) as SyncRow[];
}

async function applyTable(name: AnyTableName, incoming: Incoming[]): Promise<number> {
  if (incoming.length === 0) return 0;

  const table = tableFor(name);
  const local = await localRowsFor(
    name,
    incoming.map((row) => row.id),
  );
  const { apply } = planMerge(local, incoming);

  for (const row of apply) {
    // Rows arriving from the server are by definition already synced.
    // Mirror tables have no `syncStatus`; adding one would break the insert.
    const stripped = stripServerColumns(row);
    const values =
      name in SYNC_TABLES ? { ...stripped, syncStatus: 'synced' as const } : stripped;
    await db
      .insert(table)
      .values(values as never)
      .onConflictDoUpdate({ target: table.id, set: values as never });
  }

  return apply.length;
}

export interface PullResult {
  applied: number;
  cursor: string;
}

/** Stops a server that never clears `hasMore` from pinning the sync loop. */
const MAX_PAGES = 50;

async function pullPage(since: string | null) {
  const query = since ? `?since=${encodeURIComponent(since)}` : '';
  const response = await authedRequest<PullResponse>(`/v1/sync/pull${query}`);

  let applied = 0;
  // Mirrors first: the group rows have to exist before anything keyed to them.
  for (const name of MIRROR_TABLE_NAMES) {
    applied += await applyTable(name, response.changes[name] ?? []);
  }
  for (const name of SYNC_TABLE_NAMES) {
    applied += await applyTable(name, response.changes[name] ?? []);
  }

  await purgeLeftGroups(response.groupIds ?? []);
  await writeCursor(response.cursor);
  return { applied, response };
}

export async function pullChanges(): Promise<PullResult> {
  let since = await readCursor();
  let applied = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await pullPage(since);
    applied += result.applied;
    since = result.response.cursor;
    if (!result.response.hasMore) break;
  }

  return { applied, cursor: since ?? '' };
}
