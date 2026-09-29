import type { LocalDate, OccurrenceOverride, ScheduleRule } from '@scheduler/core';
import { eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import {
  occurrenceOverrides,
  scheduleRules,
  type OccurrenceOverrideRow,
  type ScheduleRuleRow,
} from '../schema';

export const activeRulesQuery = db
  .select()
  .from(scheduleRules)
  .where(isNull(scheduleRules.deletedAt));

export const activeOverridesQuery = db
  .select()
  .from(occurrenceOverrides)
  .where(isNull(occurrenceOverrides.deletedAt));

export function toRule(row: ScheduleRuleRow): ScheduleRule {
  return {
    id: row.id,
    activityId: row.activityId,
    title: row.title,
    notes: row.notes,
    startMinute: row.startMinute,
    durationMin: row.durationMin,
    freq: row.freq,
    detailScope: row.detailScope,
    interval: row.interval,
    byWeekday: row.byWeekday,
    byMonthDay: row.byMonthDay,
    startDate: row.startDate,
    untilDate: row.untilDate,
    priority: row.priority,
    assigneeId: row.assigneeId,
    groupId: row.groupId,
    authorId: row.authorId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export function toOverride(row: OccurrenceOverrideRow): OccurrenceOverride {
  return {
    id: row.id,
    ruleId: row.ruleId,
    occurrenceDate: row.occurrenceDate,
    status: row.status,
    startMinute: row.startMinute,
    durationMin: row.durationMin,
    activityId: row.activityId,
    title: row.title,
    notes: row.notes,
    priority: row.priority,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

/**
 * `authorId` is left to the server, which stamps it from the authenticated
 * account — a client that could set it would be able to sign someone else's
 * name to an event.
 */
export type RuleDraft = Omit<
  ScheduleRule,
  'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'authorId'
>;

export async function createRule(draft: RuleDraft) {
  const [row] = await db.insert(scheduleRules).values(created(draft)).returning();
  return row;
}

export async function updateRule(id: string, patch: Partial<RuleDraft>) {
  await db.update(scheduleRules).set(touched(patch)).where(eq(scheduleRules.id, id));
}

export async function deleteRule(id: string) {
  await db.transaction(async (tx) => {
    await tx.update(scheduleRules).set(tombstoned()).where(eq(scheduleRules.id, id));
    await tx
      .update(occurrenceOverrides)
      .set(tombstoned())
      .where(eq(occurrenceOverrides.ruleId, id));
  });
}

/**
 * Copies an event onto one day as a one-off. Duplicating the recurrence instead
 * would put an identical series on top of the original, which reads as a bug.
 * `groupId` is passed in rather than inherited so a copy of somebody else's
 * group event can land in the caller's own schedule.
 */
export async function duplicateRuleOnDate(
  ruleId: string,
  date: LocalDate,
  groupId: string | null = null,
) {
  const rule = await getRule(ruleId);
  if (!rule) return null;

  const [row] = await db
    .insert(scheduleRules)
    .values(
      created({
        activityId: rule.activityId,
        title: rule.title,
        notes: rule.notes,
        startMinute: rule.startMinute,
        durationMin: rule.durationMin,
        freq: 'none',
        detailScope: 'series',
        interval: 1,
        byWeekday: null,
        byMonthDay: null,
        startDate: date,
        untilDate: null,
        priority: rule.priority,
        assigneeId: null,
        groupId,
      }),
    )
    .returning();
  return row;
}

export async function getRule(id: string) {
  const [row] = await db.select().from(scheduleRules).where(eq(scheduleRules.id, id)).limit(1);
  return row ? toRule(row) : null;
}
