import { and, eq, lt } from 'drizzle-orm';
import type { Database } from '../db/client';
import { TABLES, type TableName } from './tables';

export type Values = Record<string, unknown> & { id: string; clientUpdatedAt: Date };

/**
 * Last-write-wins on the device's edit time. Only the row the caller was
 * authorized against can be overwritten, and its id and creation time never
 * change. Resolves to whether anything was written.
 */
export async function upsertRow(
  db: Database,
  name: TableName,
  values: Values,
  ownerId: string,
): Promise<boolean> {
  const table = TABLES[name];
  const { id: _id, createdAt: _createdAt, ...changes } = values;
  const written = await db
    .insert(table)
    .values(values as never)
    .onConflictDoUpdate({
      target: table.id,
      set: changes as never,
      where: and(lt(table.clientUpdatedAt, values.clientUpdatedAt), eq(table.userId, ownerId)),
    })
    .returning({ id: table.id });
  return written.length > 0;
}

/** Writes onto a row already known to exist under `id`, again only if newer. */
export async function updateRow(
  db: Database,
  name: TableName,
  id: string,
  values: Values,
): Promise<boolean> {
  const table = TABLES[name];
  const { id: _id, createdAt: _createdAt, ...changes } = values;
  const written = await db
    .update(table)
    .set(changes as never)
    .where(and(eq(table.id, id), lt(table.clientUpdatedAt, values.clientUpdatedAt)))
    .returning({ id: table.id });
  return written.length > 0;
}

function sqlState(error: unknown): string | null {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current; depth += 1) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return code;
    current = (current as { cause?: unknown }).cause;
  }
  return null;
}

/**
 * Bad data (class 22) or a broken constraint (class 23) is that row's problem,
 * so it is refused on its own; anything else is the server's and fails the push
 * so the device tries again later.
 */
export function isRowError(error: unknown): boolean {
  const state = sqlState(error);
  return state !== null && (state.startsWith('22') || state.startsWith('23'));
}
