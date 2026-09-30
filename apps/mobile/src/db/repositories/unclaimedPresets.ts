import { and, inArray, isNull } from "drizzle-orm";
import { db } from "../client";
import {
  activities,
  focusSessions,
  occurrenceOverrides,
  scheduleRules,
  type ActivityRow,
} from "../schema";
import { pickUnclaimedPresets } from "./pickUnclaimedPresets";

async function referencedActivityIds(ids: string[]): Promise<Set<string>> {
  const [rules, overrides, sessions] = await Promise.all([
    db
      .select({ id: scheduleRules.activityId })
      .from(scheduleRules)
      .where(inArray(scheduleRules.activityId, ids)),
    db
      .select({ id: occurrenceOverrides.activityId })
      .from(occurrenceOverrides)
      .where(inArray(occurrenceOverrides.activityId, ids)),
    db
      .select({ id: focusSessions.activityId })
      .from(focusSessions)
      .where(inArray(focusSessions.activityId, ids)),
  ]);
  return new Set(
    [...rules, ...overrides, ...sessions]
      .map((row) => row.id)
      .filter(Boolean) as string[],
  );
}

/**
 * Every device seeds the default activities before it knows the account, so a
 * second device would push a second copy of each. Once the account's own rows
 * have arrived, the untouched local copies are dropped instead; they were never
 * sent, so there is nothing to tombstone.
 */
export async function dropUnclaimedPresets(): Promise<number> {
  const rows: ActivityRow[] = await db
    .select()
    .from(activities)
    .where(and(isNull(activities.groupId), isNull(activities.deletedAt)));

  const candidates = pickUnclaimedPresets(rows);
  if (candidates.length === 0) return 0;

  const inUse = await referencedActivityIds(candidates);
  const unused = candidates.filter((id) => !inUse.has(id));
  if (unused.length > 0)
    await db.delete(activities).where(inArray(activities.id, unused));
  return unused.length;
}
