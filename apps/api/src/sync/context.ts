import type { Plan } from '@syncday/core';
import type { Database } from '../db/client';
import type { Membership } from '../lib/membership';
import type { Existing, HabitTarget, RuleTarget } from './authorize';
import {
  idsOf,
  loadExisting,
  loadGroupPlans,
  loadHabitTargets,
  loadRuleTargets,
  loadSlots,
  slotKey,
  type Slot,
} from './load';
import { PRO_TABLES } from './pro';
import type { IncomingRow, TableName } from './tables';
import type { Values } from './write';

/** Everything one table's push needs to judge its rows, loaded in a fixed number of queries. */
export interface TableContext {
  name: TableName;
  userId: string;
  membership: Membership;
  existing: Map<string, Existing>;
  habits: Map<string, HabitTarget>;
  rules: Map<string, RuleTarget>;
  slots: Map<string, Slot>;
  plans: Map<string, Plan>;
}

export async function loadContext(
  db: Database,
  name: TableName,
  rows: IncomingRow[],
  userId: string,
  membership: Membership,
): Promise<TableContext> {
  const overrides = name === 'occurrenceOverrides';
  const memberOf = idsOf(rows, 'groupId').filter((groupId) => membership.lookup(groupId));
  const [existing, habits, rules, slots, plans] = await Promise.all([
    loadExisting(db, name, rows.map((row) => row.id)),
    name === 'habitLogs' ? loadHabitTargets(db, rows) : new Map<string, HabitTarget>(),
    overrides ? loadRuleTargets(db, rows) : new Map<string, RuleTarget>(),
    overrides ? loadSlots(db, rows) : new Map<string, Slot>(),
    PRO_TABLES.has(name) ? loadGroupPlans(db, memberOf) : new Map<string, Plan>(),
  ]);
  return { name, userId, membership, existing, habits, rules, slots, plans };
}

/** Another override already holding this occurrence under a different id. */
export function takenSlot(ctx: TableContext, row: IncomingRow): Slot | undefined {
  if (ctx.name !== 'occurrenceOverrides' || ctx.existing.has(row.id)) return undefined;
  const slot = ctx.slots.get(slotKey(row.ruleId, row.occurrenceDate));
  return slot && slot.id !== row.id ? slot : undefined;
}

/** A row this push created, so a repeat later in the same push is judged as an edit. */
export function remember(ctx: TableContext, values: Values) {
  const known: Existing = {
    userId: values.userId as string,
    groupId: (values.groupId as string | null | undefined) ?? null,
    authorId: (values.authorId as string | null | undefined) ?? null,
    deletedAt: values.deletedAt as Date | null,
    ruleId: values.ruleId as string | undefined,
    occurrenceDate: values.occurrenceDate as string | undefined,
  };
  ctx.existing.set(values.id, known);
  if (ctx.name === 'occurrenceOverrides') {
    ctx.slots.set(slotKey(known.ruleId, known.occurrenceDate), { id: values.id, ...known });
  }
}
