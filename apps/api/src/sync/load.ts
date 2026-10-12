import type { Plan } from '@syncday/core';
import { and, inArray } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groups, habits, occurrenceOverrides, scheduleRules } from '../db/schema';
import { SHARED_TABLES } from '../db/syncTables';
import { withOwnerPlans } from '../lib/groupLimits';
import type { Existing, HabitTarget, RuleTarget } from './authorize';
import { TABLES, isShared, type IncomingRow, type TableName } from './tables';

export const idsOf = (rows: IncomingRow[], key: string) => [
  ...new Set(rows.map((row) => row[key]).filter((value): value is string => typeof value === 'string')),
];

export const slotKey = (ruleId: unknown, date: unknown) => `${String(ruleId)}:${String(date)}`;

export async function loadExisting(
  db: Database,
  name: TableName,
  ids: string[],
): Promise<Map<string, Existing>> {
  if (ids.length === 0) return new Map();

  if (name === 'occurrenceOverrides') {
    const rows = await db
      .select({
        id: occurrenceOverrides.id,
        userId: occurrenceOverrides.userId,
        groupId: occurrenceOverrides.groupId,
        authorId: occurrenceOverrides.authorId,
        deletedAt: occurrenceOverrides.deletedAt,
        ruleId: occurrenceOverrides.ruleId,
        occurrenceDate: occurrenceOverrides.occurrenceDate,
      })
      .from(occurrenceOverrides)
      .where(inArray(occurrenceOverrides.id, ids));
    return new Map(rows.map(({ id, ...rest }) => [id, rest]));
  }

  if (!isShared(name)) {
    const table = TABLES[name];
    const rows = await db
      .select({ id: table.id, userId: table.userId, deletedAt: table.deletedAt })
      .from(table)
      .where(inArray(table.id, ids));
    return new Map(rows.map(({ id, ...rest }) => [id, { ...rest, groupId: null, authorId: null }]));
  }

  const shared = SHARED_TABLES[name];
  const rows = await db
    .select({
      id: shared.id,
      userId: shared.userId,
      groupId: shared.groupId,
      authorId: shared.authorId,
      deletedAt: shared.deletedAt,
    })
    .from(shared)
    .where(inArray(shared.id, ids));
  return new Map(rows.map(({ id, ...rest }) => [id, rest]));
}

export async function loadHabitTargets(db: Database, rows: IncomingRow[]) {
  const ids = idsOf(rows, 'habitId');
  if (ids.length === 0) return new Map<string, HabitTarget>();
  const found = await db
    .select({ id: habits.id, groupId: habits.groupId, assigneeId: habits.assigneeId })
    .from(habits)
    .where(inArray(habits.id, ids));
  return new Map(found.map(({ id, ...target }) => [id, target]));
}

export async function loadRuleTargets(db: Database, rows: IncomingRow[]) {
  const ids = idsOf(rows, 'ruleId');
  if (ids.length === 0) return new Map<string, RuleTarget>();
  const found = await db
    .select({ id: scheduleRules.id, userId: scheduleRules.userId, groupId: scheduleRules.groupId })
    .from(scheduleRules)
    .where(inArray(scheduleRules.id, ids));
  return new Map(found.map(({ id, ...target }) => [id, target]));
}

export interface Slot extends Existing {
  id: string;
}

/** Overrides already holding each (rule, day) the push touches, whatever their id. */
export async function loadSlots(db: Database, rows: IncomingRow[]): Promise<Map<string, Slot>> {
  const ruleIds = idsOf(rows, 'ruleId');
  const dates = idsOf(rows, 'occurrenceDate');
  if (ruleIds.length === 0) return new Map();
  const found = await db
    .select({
      id: occurrenceOverrides.id,
      userId: occurrenceOverrides.userId,
      groupId: occurrenceOverrides.groupId,
      authorId: occurrenceOverrides.authorId,
      deletedAt: occurrenceOverrides.deletedAt,
      ruleId: occurrenceOverrides.ruleId,
      occurrenceDate: occurrenceOverrides.occurrenceDate,
    })
    .from(occurrenceOverrides)
    .where(
      and(
        inArray(occurrenceOverrides.ruleId, ruleIds),
        inArray(occurrenceOverrides.occurrenceDate, dates),
      ),
    );
  return new Map(found.map((slot) => [slotKey(slot.ruleId, slot.occurrenceDate), slot]));
}

/** The plan of each group's owner, which is what unlocks Pro features inside it. */
export async function loadGroupPlans(db: Database, groupIds: string[]): Promise<Map<string, Plan>> {
  if (groupIds.length === 0) return new Map();
  const found = await db
    .select({ id: groups.id, ownerId: groups.ownerId })
    .from(groups)
    .where(inArray(groups.id, groupIds));
  const planned = await withOwnerPlans(db, found);
  return new Map(planned.map((group) => [group.id, group.ownerPlan]));
}
