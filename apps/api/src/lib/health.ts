import { sql } from 'drizzle-orm';
import { createDb } from '../db/client';

export type DatabaseHealth = 'ok' | 'unreachable' | 'unconfigured';
export type SchemaHealth = 'ready' | 'missing' | 'unknown';

/**
 * postgres-js hands back a plain array of rows; the Neon HTTP driver hands back
 * the whole result with them under `rows`. Local runs only ever see the first
 * shape, so this is the seam where the two have to be reconciled — assuming
 * either one reports a healthy database as broken.
 */
export function rowsOf<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];

  const rows = (result as { rows?: unknown } | null)?.rows;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

export interface Health {
  database: DatabaseHealth;
  schema: SchemaHealth;
}

/**
 * Whether the database answers and whether the migrations have run. Reports
 * nothing beyond that: the endpoint is public, so a failure must not leak the
 * host, the driver or the reason.
 */
export async function checkHealth(databaseUrl: string | undefined): Promise<Health> {
  if (!databaseUrl) return { database: 'unconfigured', schema: 'unknown' };

  const db = createDb(databaseUrl);

  try {
    await db.execute(sql`select 1`);
  } catch {
    return { database: 'unreachable', schema: 'unknown' };
  }

  // A reachable but unmigrated database is the state a first deploy lands in,
  // and it looks identical to a healthy one until the first request fails.
  try {
    const result = await db.execute(
      sql`select to_regclass('public.schedule_rules') is not null as ready`,
    );
    const [row] = rowsOf<{ ready: boolean }>(result);
    return { database: 'ok', schema: row?.ready ? 'ready' : 'missing' };
  } catch {
    return { database: 'ok', schema: 'unknown' };
  }
}
