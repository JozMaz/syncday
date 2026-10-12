import type { Database } from '../db/client';
import { loadMembership, type Membership } from '../lib/membership';
import type { NewSharedRows } from '../lib/syncNotices';
import {
  authorizeAnswer,
  authorizeLog,
  authorizeOverride,
  authorizePrivate,
  authorizeShared,
  type Existing,
  type Ownership,
} from './authorize';
import { loadContext, remember, takenSlot, type TableContext } from './context';
import { lacksGroupPro } from './pro';
import { TABLE_NAMES, isShared, type IncomingRow, type TableName } from './tables';
import { clientStamp, serverStamps } from './timestamps';
import { parseRow, rawId } from './validate';
import { isRowError, updateRow, upsertRow, type Values } from './write';

/** Matches the app's own batch size; anything bigger is not a device syncing. */
export const MAX_PUSH_ROWS = 500;

function ownershipOf(row: IncomingRow, existing: Existing | undefined, ctx: TableContext): Ownership | null {
  const { name, userId, membership } = ctx;
  switch (name) {
    case 'habitLogs':
      return authorizeLog(existing, userId, membership, ctx.habits.get(row.habitId as string));
    case 'eventResponses':
      return authorizeAnswer(row, existing, userId, membership);
    case 'occurrenceOverrides':
      return authorizeOverride(row, existing, userId, membership, ctx.rules.get(row.ruleId as string));
    default:
      return isShared(name)
        ? authorizeShared(row, existing, userId, membership)
        : authorizePrivate(existing, userId);
  }
}

type Verdict =
  | { kind: 'rejected' }
  | { kind: 'stale' }
  | { kind: 'written'; values: Values; created: boolean };

async function applyRow(db: Database, row: IncomingRow, ctx: TableContext): Promise<Verdict> {
  const now = new Date();
  const stamp = clientStamp(row, now);
  if (!stamp) return { kind: 'rejected' };

  const slot = takenSlot(ctx, row);
  const existing = slot ?? ctx.existing.get(row.id);
  const ownership = ownershipOf(row, existing, ctx);
  if (!ownership || lacksGroupPro(ctx.name, row, ownership, ctx.plans)) return { kind: 'rejected' };

  const values: Values = { ...row, ...ownership, ...serverStamps(row, stamp, existing?.deletedAt, now) };

  if (slot) {
    // Two devices overrode the same occurrence under different ids. The server
    // keeps its row and takes the newer values; the device drops its copy and
    // pulls the kept one back.
    await updateRow(db, ctx.name, slot.id, { ...values, id: slot.id });
    return { kind: 'rejected' };
  }

  if (!(await upsertRow(db, ctx.name, values, existing?.userId ?? ctx.userId))) return { kind: 'stale' };
  if (!existing) remember(ctx, values);
  return { kind: 'written', values, created: !existing };
}

export interface TableOutcome {
  applied: number;
  /** Ids the caller may not write, so the device can stop resending them. */
  rejected: string[];
  /** Rows that did not exist before and now live in a group. */
  created: Values[];
}

export async function pushTable(
  db: Database,
  name: TableName,
  userId: string,
  membership: Membership,
  raws: unknown[],
): Promise<TableOutcome> {
  const outcome: TableOutcome = { applied: 0, rejected: [], created: [] };
  const rows: { row: IncomingRow; sentAs: string }[] = [];

  for (const raw of raws) {
    const row = parseRow(name, raw);
    if (!row) {
      const id = rawId(raw);
      if (id) outcome.rejected.push(id);
      continue;
    }
    // Settings are keyed by account, so nobody can claim another's id first.
    rows.push({ row: name === 'userSettings' ? { ...row, id: userId } : row, sentAs: row.id });
  }

  const ctx = await loadContext(db, name, rows.map(({ row }) => row), userId, membership);

  for (const { row, sentAs } of rows) {
    let verdict: Verdict;
    try {
      verdict = await applyRow(db, row, ctx);
    } catch (error) {
      if (!isRowError(error)) throw error;
      verdict = { kind: 'rejected' };
    }

    if (verdict.kind === 'rejected') outcome.rejected.push(sentAs);
    if (verdict.kind !== 'written') continue;
    outcome.applied += 1;
    if (verdict.created && verdict.values.groupId && !verdict.values.deletedAt) {
      outcome.created.push(verdict.values);
    }
  }

  return outcome;
}

export interface PushOutcome {
  applied: Record<string, number>;
  rejected: Record<string, string[]>;
  created: NewSharedRows;
}

export async function pushChanges(
  db: Database,
  userId: string,
  changes: Record<string, unknown[]>,
): Promise<PushOutcome> {
  const membership = await loadMembership(db, userId);
  const result: PushOutcome = {
    applied: {},
    rejected: {},
    created: { scheduleRules: [], groupNotes: [] },
  };

  for (const name of TABLE_NAMES) {
    const rows = changes[name];
    if (!rows?.length) continue;

    const outcome = await pushTable(db, name, userId, membership, rows);
    result.applied[name] = outcome.applied;
    if (outcome.rejected.length > 0) result.rejected[name] = outcome.rejected;
    if (name === 'scheduleRules' || name === 'groupNotes') result.created[name] = outcome.created;
  }

  return result;
}

export const countRows = (changes: Record<string, unknown[]>) =>
  Object.values(changes).reduce((total, rows) => total + rows.length, 0);
