import {
  diffChecklist,
  itemsForScope,
  nextSortOrder,
  type ChecklistDraft,
  type ChecklistItem,
  type LocalDate,
} from '@scheduler/core';
import { eq, inArray, isNull } from 'drizzle-orm';
import { db } from '../client';
import { created, tombstoned, touched } from '../mutation';
import { checklistItems, type ChecklistItemRow } from '../schema';

export const activeChecklistQuery = db
  .select()
  .from(checklistItems)
  .where(isNull(checklistItems.deletedAt));

export function toChecklistItem(row: ChecklistItemRow): ChecklistItem {
  return {
    id: row.id,
    ruleId: row.ruleId,
    occurrenceDate: row.occurrenceDate as LocalDate | null,
    text: row.text,
    doneOn: row.doneOn as LocalDate | null,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export async function addChecklistItem(
  ruleId: string,
  occurrenceDate: LocalDate | null,
  text: string,
  existing: readonly ChecklistItem[],
) {
  await db.insert(checklistItems).values(
    created({
      ruleId,
      occurrenceDate,
      text,
      doneOn: null,
      sortOrder: nextSortOrder(existing),
    }),
  );
}

/** Ticking records the day, so a line shared by a series resets on the next one. */
export async function setChecklistItemDone(id: string, doneOn: LocalDate | null) {
  await db.update(checklistItems).set(touched({ doneOn })).where(eq(checklistItems.id, id));
}

export async function renameChecklistItem(id: string, text: string) {
  await db.update(checklistItems).set(touched({ text })).where(eq(checklistItems.id, id));
}

export async function removeChecklistItem(id: string) {
  await db.update(checklistItems).set(tombstoned()).where(eq(checklistItems.id, id));
}

export async function listChecklistForScope(
  ruleId: string,
  scope: LocalDate | null,
): Promise<ChecklistItem[]> {
  const rows = await db.select().from(checklistItems).where(eq(checklistItems.ruleId, ruleId));
  return itemsForScope(rows.map(toChecklistItem), ruleId, scope);
}

/**
 * Writes a form's draft list in one pass. The editor keeps drafts in memory so
 * Cancel really cancels; this is the only place they reach the database.
 */
export async function saveChecklistDrafts(
  ruleId: string,
  scope: LocalDate | null,
  drafts: readonly ChecklistDraft[],
) {
  const existing = await listChecklistForScope(ruleId, scope);
  const { inserts, updates, removals } = diffChecklist(existing, drafts);

  await db.transaction(async (tx) => {
    if (inserts.length > 0) {
      await tx.insert(checklistItems).values(
        inserts.map((line) =>
          created({ ruleId, occurrenceDate: scope, doneOn: null, ...line }),
        ),
      );
    }

    for (const { id, ...line } of updates) {
      await tx.update(checklistItems).set(touched(line)).where(eq(checklistItems.id, id));
    }

    if (removals.length > 0) {
      await tx
        .update(checklistItems)
        .set(tombstoned())
        .where(inArray(checklistItems.id, removals));
    }
  });
}
