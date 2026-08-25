import type { ReminderAnchor } from '@scheduler/core';
import { eq, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned } from '../mutation';
import { reminders } from '../schema';

export interface ReminderSpec {
  anchor: ReminderAnchor;
  offsetMin: number;
}

export const activeRemindersQuery = db
  .select()
  .from(reminders)
  .where(isNull(reminders.deletedAt));

export async function replaceRemindersForRule(ruleId: string, specs: ReminderSpec[]) {
  await db.transaction(async (tx) => {
    await tx.update(reminders).set(tombstoned()).where(eq(reminders.ruleId, ruleId));
    if (specs.length === 0) return;
    await tx
      .insert(reminders)
      .values(specs.map((spec) => created({ ruleId, ...spec, enabled: true })));
  });
}

export async function listRemindersForRule(ruleId: string): Promise<ReminderSpec[]> {
  const rows = await db.select().from(reminders).where(eq(reminders.ruleId, ruleId));
  return rows
    .filter((row) => !row.deletedAt && row.enabled)
    .map(({ anchor, offsetMin }) => ({ anchor, offsetMin }));
}
