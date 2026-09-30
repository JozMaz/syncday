import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { authedRequest } from './client';
import { SYNC_TABLE_NAMES, SYNC_TABLES, stripServerColumns, type SyncTableName } from './tables';

type Row = Record<string, unknown> & { id: string; updatedAt: string };

interface SentRow {
  id: string;
  updatedAt: string;
}

async function pendingFor(name: SyncTableName): Promise<Row[]> {
  const table = SYNC_TABLES[name];
  const rows = await db.select().from(table).where(eq(table.syncStatus, 'pending'));
  return rows as Row[];
}

export async function hasPendingChanges(): Promise<boolean> {
  for (const name of SYNC_TABLE_NAMES) {
    const table = SYNC_TABLES[name];
    const [row] = await db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.syncStatus, 'pending'))
      .limit(1);
    if (row) return true;
  }
  return false;
}

/**
 * Matching on `updatedAt` as well as `id` is what keeps a row edited while the
 * push was in flight pending: its timestamp moved, so it is left alone and goes
 * out in the next round.
 */
async function markSynced(name: SyncTableName, sent: SentRow[]) {
  const table = SYNC_TABLES[name];
  for (const row of sent) {
    await db
      .update(table)
      .set({ syncStatus: 'synced' })
      .where(and(eq(table.id, row.id), eq(table.updatedAt, row.updatedAt)));
  }
}

export interface PushResult {
  sent: number;
  /** Rows the server refused, which a later pull will replace with its own. */
  rejected: number;
  cursor: string | null;
}

export async function pushChanges(): Promise<PushResult> {
  const changes: Record<string, unknown[]> = {};
  const sentRows: Partial<Record<SyncTableName, SentRow[]>> = {};
  let sent = 0;

  for (const name of SYNC_TABLE_NAMES) {
    const rows = await pendingFor(name);
    if (rows.length === 0) continue;

    changes[name] = rows.map(stripServerColumns);
    sentRows[name] = rows.map(({ id, updatedAt }) => ({ id, updatedAt }));
    sent += rows.length;
  }

  if (sent === 0) return { sent: 0, rejected: 0, cursor: null };

  const response = await authedRequest<{
    cursor: string;
    rejected?: Partial<Record<SyncTableName, string[]>>;
  }>('/v1/sync/push', { method: 'POST', body: JSON.stringify({ changes }) });

  let rejected = 0;
  for (const name of SYNC_TABLE_NAMES) {
    // A refused row is still marked synced. Resending it would be refused every
    // round for ever; the next pull brings back the version the server kept.
    await markSynced(name, sentRows[name] ?? []);
    rejected += response.rejected?.[name]?.length ?? 0;
  }

  return { sent, rejected, cursor: response.cursor };
}
