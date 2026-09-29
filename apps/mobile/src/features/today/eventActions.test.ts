import { describe, expect, it } from 'vitest';
import { actionAt, buildActionSheet, buildContextMenu } from './eventActions';

describe('buildActionSheet', () => {
  it('offers skipping only when the event repeats', () => {
    expect(buildActionSheet(true).options).toContain('Skip this day');
    expect(buildActionSheet(false).options).not.toContain('Skip this day');
  });

  it('puts cancel last and delete just before it', () => {
    for (const repeats of [true, false]) {
      const plan = buildActionSheet(repeats);
      expect(plan.actions[plan.cancelIndex]).toBe('cancel');
      expect(plan.actions[plan.destructiveIndex]).toBe('delete');
    }
  });

  it('keeps labels and actions the same length', () => {
    for (const repeats of [true, false]) {
      const plan = buildActionSheet(repeats);
      expect(plan.options).toHaveLength(plan.actions.length);
    }
  });
});

describe('buildContextMenu', () => {
  it('offers skipping only when the event repeats', () => {
    expect(buildContextMenu(true).map((e) => e.action)).toContain('skip');
    expect(buildContextMenu(false).map((e) => e.action)).not.toContain('skip');
  });

  it('marks only delete as destructive', () => {
    const destructive = buildContextMenu(true).filter((e) => e.destructive);
    expect(destructive.map((e) => e.action)).toEqual(['delete']);
  });

  it('has no cancel entry: dismissing the menu is the cancel', () => {
    expect(buildContextMenu(true).map((e) => e.action)).not.toContain('cancel');
  });

  it('offers the same choices as the sheet', () => {
    for (const repeats of [true, false]) {
      const sheet = buildActionSheet(repeats).actions.filter((a) => a !== 'cancel');
      expect(buildContextMenu(repeats).map((e) => e.action)).toEqual(sheet);
    }
  });

  it('gives every entry an icon', () => {
    expect(buildContextMenu(true).every((e) => e.symbol.length > 0)).toBe(true);
  });
});

describe('actionAt', () => {
  it('maps each index to its action', () => {
    const plan = buildActionSheet(true);
    expect(plan.actions.map((_, index) => actionAt(plan, index))).toEqual([
      'edit',
      'duplicate',
      'skip',
      'delete',
      'cancel',
    ]);
  });

  it('treats an out-of-range index as a dismissal', () => {
    const plan = buildActionSheet(false);
    expect(actionAt(plan, 99)).toBe('cancel');
    expect(actionAt(plan, -1)).toBe('cancel');
  });
});

describe('without the right to edit', () => {
  it('offers a personal copy and nothing else', () => {
    const plan = buildActionSheet(true, false);
    expect(plan.actions).toEqual(['duplicate', 'cancel']);
    expect(plan.options[0]).toBe('Copy to my schedule');
  });

  it('leaves no destructive option to hit', () => {
    expect(buildActionSheet(true, false).destructiveIndex).toBe(-1);
  });

  it('still reports cancel at the end', () => {
    const plan = buildActionSheet(false, false);
    expect(actionAt(plan, plan.cancelIndex)).toBe('cancel');
  });

  it('strips edit, skip and delete from the context menu', () => {
    const actions = buildContextMenu(true, false).map((entry) => entry.action);
    expect(actions).toEqual(['duplicate']);
  });

  it('keeps the full menu when editing is allowed', () => {
    expect(buildContextMenu(true, true).map((e) => e.action)).toEqual([
      'edit',
      'duplicate',
      'skip',
      'delete',
    ]);
  });
});

describe('marking', () => {
  it('offers done and missed on an unmarked event', () => {
    expect(buildContextMenu(false, true, null).map((e) => e.action).slice(0, 2)).toEqual([
      'done',
      'missed',
    ]);
  });

  it('offers only an undo once marked', () => {
    const actions = buildContextMenu(false, true, 'done').map((e) => e.action);
    expect(actions).toContain('unmark');
    expect(actions).not.toContain('done');
  });

  it('lets a read-only member mark it for themselves', () => {
    expect(buildContextMenu(true, false, null).map((e) => e.action)).toEqual([
      'done',
      'missed',
      'duplicate',
    ]);
  });

  it('leaves marking out when not asked for', () => {
    expect(buildContextMenu(true).map((e) => e.action)).not.toContain('done');
  });
});
