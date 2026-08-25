export interface SyncRow {
  id: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type SyncStatus = 'pending' | 'synced';

export type MergeDecision = 'apply' | 'skip';

/**
 * Last-write-wins per row. A tie resolves to `skip` so an unchanged pull never
 * clobbers a local edit that happens to share a timestamp.
 */
export function resolveIncoming(
  local: SyncRow | undefined,
  incoming: SyncRow,
): MergeDecision {
  if (!local) return 'apply';
  return incoming.updatedAt > local.updatedAt ? 'apply' : 'skip';
}

export interface MergePlan<T extends SyncRow> {
  apply: T[];
  skipped: T[];
}

export function planMerge<T extends SyncRow>(
  localRows: readonly SyncRow[],
  incoming: readonly T[],
): MergePlan<T> {
  const byId = new Map(localRows.map((row) => [row.id, row]));
  const plan: MergePlan<T> = { apply: [], skipped: [] };

  for (const row of incoming) {
    if (resolveIncoming(byId.get(row.id), row) === 'apply') plan.apply.push(row);
    else plan.skipped.push(row);
  }
  return plan;
}

/**
 * Rows the server has not seen. A row edited again while a push was in flight
 * stays pending, so nothing is lost.
 */
export function pendingRows<T extends { syncStatus: SyncStatus }>(rows: readonly T[]): T[] {
  return rows.filter((row) => row.syncStatus === 'pending');
}

export function isDeleted(row: SyncRow): boolean {
  return row.deletedAt !== null;
}
