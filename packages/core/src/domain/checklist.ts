import type { Id, SyncMeta } from './common';
import type { LocalDate } from '../time';

/**
 * A line under an event's note. `occurrenceDate` is the scope: null when the
 * line belongs to the event itself and every repeat shows it, a date when it
 * belongs to that one day. See `detailsScopeOf`.
 */
export interface ChecklistItem extends SyncMeta {
  id: Id;
  ruleId: Id;
  occurrenceDate: LocalDate | null;
  text: string;
  /**
   * The day this line was ticked on, rather than a flag. A shared line has to
   * share its text without sharing its ticks, or Monday's progress would show
   * up again on Tuesday.
   */
  doneOn: LocalDate | null;
  sortOrder: number;
}

export function isChecklistItemDone(item: ChecklistItem, date: LocalDate): boolean {
  return item.doneOn === date;
}

export function itemsForScope(
  items: readonly ChecklistItem[],
  ruleId: Id,
  scope: LocalDate | null,
): ChecklistItem[] {
  return items
    .filter(
      (item) =>
        !item.deletedAt && item.ruleId === ruleId && item.occurrenceDate === scope,
    )
    .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
}

export function checklistProgress(
  items: readonly ChecklistItem[],
  date: LocalDate,
): { done: number; total: number } {
  return {
    done: items.filter((item) => isChecklistItemDone(item, date)).length,
    total: items.length,
  };
}

/** Longest list a block of this length may preview, before it crowds the day. */
const MAX_PREVIEW = 6;
const MINUTES_PER_LINE = 30;
const MIN_DURATION_FOR_PREVIEW = 45;

/**
 * How many lines a block can show on the day view. Tied to duration so a short
 * workout shows a couple and a long stretch shows more, rather than every card
 * growing to fit whatever list it holds.
 */
export function checklistCapacity(durationMin: number): number {
  if (durationMin < MIN_DURATION_FOR_PREVIEW) return 0;
  return Math.min(MAX_PREVIEW, Math.floor(durationMin / MINUTES_PER_LINE));
}

export interface ChecklistPreview {
  shown: ChecklistItem[];
  hidden: number;
}

/**
 * Keeps the order the lines were written in. Floating done items to the end
 * would move a line out from under the finger that just ticked it.
 */
export function checklistPreview(
  items: readonly ChecklistItem[],
  durationMin: number,
): ChecklistPreview {
  const capacity = checklistCapacity(durationMin);
  if (capacity === 0) return { shown: [], hidden: items.length };

  return { shown: items.slice(0, capacity), hidden: Math.max(0, items.length - capacity) };
}

/** Places a new line after the current last one, leaving gaps for reordering. */
export function nextSortOrder(items: readonly ChecklistItem[]): number {
  return items.reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
}

/** A line while it is being edited; `id` is null until the line is first saved. */
export interface ChecklistDraft {
  id: Id | null;
  text: string;
}

export function toChecklistDraft(item: ChecklistItem): ChecklistDraft {
  return { id: item.id, text: item.text };
}

export interface ChecklistDiff {
  inserts: { text: string; sortOrder: number }[];
  updates: { id: Id; text: string; sortOrder: number }[];
  removals: Id[];
}

/**
 * What a form has to write to turn `existing` into `drafts`. Ticks are left
 * alone: the editor changes what the lines say, never what has been done.
 */
export function diffChecklist(
  existing: readonly ChecklistItem[],
  drafts: readonly ChecklistDraft[],
): ChecklistDiff {
  const kept = new Set<Id>();
  const diff: ChecklistDiff = { inserts: [], updates: [], removals: [] };

  drafts.forEach((draft, sortOrder) => {
    const text = draft.text.trim();
    if (!text) return;

    const match = draft.id ? existing.find((item) => item.id === draft.id) : undefined;
    if (!match) {
      diff.inserts.push({ text, sortOrder });
      return;
    }

    kept.add(match.id);
    if (match.text !== text || match.sortOrder !== sortOrder) {
      diff.updates.push({ id: match.id, text, sortOrder });
    }
  });

  diff.removals = existing.filter((item) => !kept.has(item.id)).map((item) => item.id);
  return diff;
}

export function isChecklistDiffEmpty(diff: ChecklistDiff): boolean {
  return (
    diff.inserts.length === 0 && diff.updates.length === 0 && diff.removals.length === 0
  );
}
