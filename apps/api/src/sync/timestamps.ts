import type { IncomingRow } from './tables';

/** How far ahead of the server a device clock may run before its writes are refused. */
export const MAX_CLOCK_AHEAD_MS = 5 * 60_000;

/**
 * How far behind now a pull cursor sits. A write stamped just before a pull
 * can commit just after it; lagging the cursor means the next pull still sees
 * it. Repeats are harmless, the device merges them away.
 */
export const PULL_LAG_MS = 5_000;

/**
 * The device's edit time, which only decides last-write-wins. Clamped to now,
 * so no write can claim to come from the future and lock everyone else out;
 * null when the clock is too far ahead to trust at all.
 */
export function clientStamp(row: IncomingRow, now: Date): Date | null {
  const at = row.updatedAt.getTime();
  if (at > now.getTime() + MAX_CLOCK_AHEAD_MS) return null;
  return new Date(Math.min(at, now.getTime()));
}

export interface ServerStamps {
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  clientUpdatedAt: Date;
}

/**
 * Everything a pull relies on comes from the server's clock. A row keeps the
 * moment it was first deleted, however many times the tombstone is resent.
 */
export function serverStamps(
  row: IncomingRow,
  clientUpdatedAt: Date,
  deletedBefore: Date | null | undefined,
  now: Date,
): ServerStamps {
  return {
    createdAt: row.createdAt.getTime() > now.getTime() ? now : row.createdAt,
    updatedAt: now,
    deletedAt: row.deletedAt ? (deletedBefore ?? now) : null,
    clientUpdatedAt,
  };
}

export const lagged = (now: Date) => new Date(now.getTime() - PULL_LAG_MS);

/** A cursor from the future would hide every later change; such a device starts over. */
export function parseSince(value: string | undefined, now: Date): Date | null {
  if (!value) return new Date(0);
  const since = new Date(value);
  if (Number.isNaN(since.getTime())) return null;
  return since.getTime() > now.getTime() ? new Date(0) : since;
}
