import { describe, expect, it } from 'vitest';
import { buildContextMenu } from './eventActions';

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

  it('gives every entry an icon', () => {
    expect(buildContextMenu(true).every((e) => e.symbol.length > 0)).toBe(true);
  });
});

describe('without the right to edit', () => {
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
