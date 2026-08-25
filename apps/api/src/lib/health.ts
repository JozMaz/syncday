import { sql } from 'drizzle-orm';
import { createDb } from '../db/client';

export type DatabaseHealth = 'ok' | 'unreachable' | 'unconfigured';
export type SchemaHealth = 'ready' | 'missing' | 'unknown';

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
    const rows = result as unknown as { ready: boolean }[];
    return { database: 'ok', schema: rows[0]?.ready ? 'ready' : 'missing' };
  } catch {
    return { database: 'ok', schema: 'unknown' };
  }
}
