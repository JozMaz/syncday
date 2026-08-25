import { sql } from 'drizzle-orm';
import { createDb } from '../db/client';

export type DatabaseHealth = 'ok' | 'unreachable' | 'unconfigured';

/**
 * Whether the database answers at all. Deliberately reports nothing beyond
 * that: the endpoint is public, so a failure must not leak the host, the
 * driver or the reason.
 */
export async function databaseHealth(databaseUrl: string | undefined): Promise<DatabaseHealth> {
  if (!databaseUrl) return 'unconfigured';

  try {
    await createDb(databaseUrl).execute(sql`select 1`);
    return 'ok';
  } catch {
    return 'unreachable';
  }
}
