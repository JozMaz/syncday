import { describe, expect, it } from 'vitest';
import {
  checklistCapacity,
  checklistPreview,
  checklistProgress,
  diffChecklist,
  isChecklistDiffEmpty,
  isChecklistItemDone,
  toChecklistDraft,
  itemsForScope,
  nextSortOrder,
  type ChecklistItem,
} from './checklist';

const item = (over: Partial<ChecklistItem> = {}): ChecklistItem => ({
  id: 'i1',
  ruleId: 'r1',
  occurrenceDate: null,
  text: 'Warm up',
  doneOn: null,
  sortOrder: 0,
  createdAt: '2026-08-24T10:00:00.000Z',
  updatedAt: '2026-08-24T10:00:00.000Z',
  deletedAt: null,
  ...over,
});

describe('isChecklistItemDone', () => {
  it('is done on the day it was ticked', () => {
    expect(isChecklistItemDone(item({ doneOn: '2026-08-24' }), '2026-08-24')).toBe(true);
  });

  it('starts clean again on the next repeat', () => {
    expect(isChecklistItemDone(item({ doneOn: '2026-08-24' }), '2026-08-25')).toBe(false);
  });

  it('is not done when it was never ticked', () => {
    expect(isChecklistItemDone(item(), '2026-08-24')).toBe(false);
  });
});

describe('itemsForScope', () => {
  it('keeps a day list separate from the series list', () => {
    const items = [
      item({ id: 'series', occurrenceDate: null }),
      item({ id: 'monday', occurrenceDate: '2026-08-24' }),
    ];
    expect(itemsForScope(items, 'r1', '2026-08-24').map((i) => i.id)).toEqual(['monday']);
    expect(itemsForScope(items, 'r1', null).map((i) => i.id)).toEqual(['series']);
  });

  it('ignores other events', () => {
    const items = [item({ id: 'mine' }), item({ id: 'theirs', ruleId: 'r2' })];
    expect(itemsForScope(items, 'r1', null).map((i) => i.id)).toEqual(['mine']);
  });

  it('ignores deleted lines', () => {
    const items = [item({ id: 'gone', deletedAt: '2026-08-24T11:00:00.000Z' })];
    expect(itemsForScope(items, 'r1', null)).toEqual([]);
  });

  it('orders by sortOrder, then by age', () => {
    const items = [
      item({ id: 'third', sortOrder: 2 }),
      item({ id: 'first', sortOrder: 0 }),
      item({ id: 'second', sortOrder: 1 }),
    ];
    expect(itemsForScope(items, 'r1', null).map((i) => i.id)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });
});

describe('checklistProgress', () => {
  it('counts what is done on that day', () => {
    const items = [
      item({ doneOn: '2026-08-24' }),
      item({ doneOn: null }),
      item({ doneOn: '2026-08-24' }),
    ];
    expect(checklistProgress(items, '2026-08-24')).toEqual({ done: 2, total: 3 });
  });

  it('does not carry a shared line\'s ticks into the next repeat', () => {
    const items = [item({ doneOn: '2026-08-24' }), item({ doneOn: '2026-08-24' })];
    expect(checklistProgress(items, '2026-08-25')).toEqual({ done: 0, total: 2 });
  });

  it('handles an empty list', () => {
    expect(checklistProgress([], '2026-08-24')).toEqual({ done: 0, total: 0 });
  });
});

describe('checklistCapacity', () => {
  it('shows nothing on a very short block', () => {
    expect(checklistCapacity(30)).toBe(0);
    expect(checklistCapacity(44)).toBe(0);
  });

  it('fits a couple of lines in an hour', () => {
    expect(checklistCapacity(60)).toBe(2);
    expect(checklistCapacity(90)).toBe(3);
  });

  it('fits more in a long stretch', () => {
    expect(checklistCapacity(240)).toBe(6);
  });

  it('caps so one block cannot swallow the day', () => {
    expect(checklistCapacity(480)).toBe(6);
    expect(checklistCapacity(1440)).toBe(6);
  });

  it('never goes negative', () => {
    expect(checklistCapacity(0)).toBe(0);
  });
});

describe('checklistPreview', () => {
  const list = [
    item({ id: 'a', doneOn: '2026-08-24' }),
    item({ id: 'b' }),
    item({ id: 'c' }),
    item({ id: 'd' }),
  ];

  it('keeps the order the lines were written in', () => {
    const { shown } = checklistPreview(list, 60);
    expect(shown.map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('leaves a ticked line where it is', () => {
    const ticked = [item({ id: 'a' }), item({ id: 'b', doneOn: '2026-08-24' }), item({ id: 'c' })];
    expect(checklistPreview(ticked, 90).shown.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('does not reorder when a line is ticked', () => {
    const before = checklistPreview(list, 240).shown.map((i) => i.id);
    const after = checklistPreview(
      list.map((i) => (i.id === 'c' ? { ...i, doneOn: '2026-08-24' } : i)),
      240,
    ).shown.map((i) => i.id);
    expect(after).toEqual(before);
  });

  it('reports how many did not fit', () => {
    expect(checklistPreview(list, 60).hidden).toBe(2);
  });

  it('hides everything on a block too short to preview', () => {
    expect(checklistPreview(list, 30)).toEqual({ shown: [], hidden: 4 });
  });

  it('shows the lot when it fits', () => {
    const { shown, hidden } = checklistPreview(list, 240);
    expect(shown).toHaveLength(4);
    expect(hidden).toBe(0);
  });

  it('handles an empty list', () => {
    expect(checklistPreview([], 240)).toEqual({ shown: [], hidden: 0 });
  });
});

describe('nextSortOrder', () => {
  it('starts at zero', () => {
    expect(nextSortOrder([])).toBe(0);
  });

  it('lands after the current last line', () => {
    expect(nextSortOrder([item({ sortOrder: 0 }), item({ sortOrder: 4 })])).toBe(5);
  });
});

describe('diffChecklist', () => {
  const existing = [
    item({ id: 'a', text: 'Shoes', sortOrder: 0 }),
    item({ id: 'b', text: 'Towel', sortOrder: 1 }),
  ];

  it('writes nothing when nothing changed', () => {
    const diff = diffChecklist(existing, existing.map(toChecklistDraft));
    expect(isChecklistDiffEmpty(diff)).toBe(true);
  });

  it('inserts a line that has no id yet', () => {
    const diff = diffChecklist(existing, [
      ...existing.map(toChecklistDraft),
      { id: null, text: 'Bottle' },
    ]);
    expect(diff.inserts).toEqual([{ text: 'Bottle', sortOrder: 2 }]);
  });

  it('updates renamed text', () => {
    const diff = diffChecklist(existing, [
      { id: 'a', text: 'Trainers' },
      { id: 'b', text: 'Towel' },
    ]);
    expect(diff.updates).toEqual([{ id: 'a', text: 'Trainers', sortOrder: 0 }]);
  });

  it('renumbers a reordered line', () => {
    const diff = diffChecklist(existing, [
      { id: 'b', text: 'Towel' },
      { id: 'a', text: 'Shoes' },
    ]);
    expect(diff.updates).toEqual([
      { id: 'b', text: 'Towel', sortOrder: 0 },
      { id: 'a', text: 'Shoes', sortOrder: 1 },
    ]);
  });

  it('removes a line that is gone from the draft', () => {
    const diff = diffChecklist(existing, [{ id: 'a', text: 'Shoes' }]);
    expect(diff.removals).toEqual(['b']);
  });

  it('drops a blank line rather than saving it', () => {
    const diff = diffChecklist([], [{ id: null, text: '   ' }]);
    expect(isChecklistDiffEmpty(diff)).toBe(true);
  });

  it('treats a blanked line as a removal', () => {
    const diff = diffChecklist(existing, [
      { id: 'a', text: 'Shoes' },
      { id: 'b', text: '' },
    ]);
    expect(diff.removals).toEqual(['b']);
  });

  it('trims what it writes', () => {
    const diff = diffChecklist([], [{ id: null, text: '  Bottle  ' }]);
    expect(diff.inserts).toEqual([{ text: 'Bottle', sortOrder: 0 }]);
  });
});
