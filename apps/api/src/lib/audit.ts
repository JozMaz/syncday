import { newId } from '@syncday/core';
import { eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { adminAudit } from '../db/schema';

export type AuditOutcome = 'pending' | 'ok' | 'failed';

export interface AuditEntry {
  adminId: string;
  action: string;
  targetUserId: string | null;
  details?: Record<string, unknown>;
}

export async function recordAdminAction(db: Database, entry: AuditEntry): Promise<string> {
  const id = newId();
  await db.insert(adminAudit).values({ id, ...entry, details: entry.details ?? {} });
  return id;
}

async function recordOutcome(db: Database, id: string, outcome: AuditOutcome) {
  try {
    await db
      .update(adminAudit)
      .set({ details: sql`coalesce(${adminAudit.details}, '{}'::jsonb) || ${JSON.stringify({ outcome })}::jsonb` })
      .where(eq(adminAudit.id, id));
  } catch (error) {
    console.error('audit outcome not recorded', error);
  }
}

/**
 * The intent is written before anything outside is touched, and what came of it
 * after, so a change that half-happened still leaves a trace of who started it.
 */
export async function audited<T>(db: Database, entry: AuditEntry, work: () => Promise<T>): Promise<T> {
  const id = await recordAdminAction(db, {
    ...entry,
    details: { ...entry.details, outcome: 'pending' satisfies AuditOutcome },
  });
  try {
    const result = await work();
    await recordOutcome(db, id, 'ok');
    return result;
  } catch (error) {
    await recordOutcome(db, id, 'failed');
    throw error;
  }
}
