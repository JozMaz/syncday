import { beforeEach, describe, expect, it } from 'vitest';
import { makeSegment, resetIds } from '../testing/factories';
import { conflictsFor, conflictsWithSlot } from './conflicts';
import { inScope, resolveScope, scopeTarget } from './scope';

beforeEach(resetIds);

const seg = (key: string, startMinute: number, endMinute: number, ruleId = key) =>
  makeSegment({ key, ruleId, startMinute, endMinute });

const keys = (list: { key: string }[] | undefined) => (list ?? []).map((s) => s.key);

describe('conflictsFor', () => {
  it('pairs only events that overlap each other directly', () => {
    const map = conflictsFor([seg('a', 540, 600), seg('b', 580, 660), seg('c', 630, 700)]);
    expect(keys(map.get('a'))).toEqual(['b']);
    expect(keys(map.get('b'))).toEqual(['a', 'c']);
    expect(keys(map.get('c'))).toEqual(['b']);
  });

  it('does not count blocks that only touch', () => {
    expect(conflictsFor([seg('a', 540, 600), seg('b', 600, 660)]).size).toBe(0);
  });

  it('works on unsorted input and identical blocks', () => {
    const map = conflictsFor([seg('b', 540, 600), seg('a', 540, 600)]);
    expect(keys(map.get('a'))).toEqual(['b']);
    expect(conflictsFor([]).size).toBe(0);
  });
});

describe('conflictsWithSlot', () => {
  it('ignores the event being edited', () => {
    const day = [seg('a', 540, 600, 'rule-a'), seg('b', 560, 620, 'rule-b')];
    expect(keys(conflictsWithSlot({ startMinute: 550, endMinute: 570, ruleId: 'rule-a' }, day))).toEqual(['b']);
  });
});

describe('scope', () => {
  it('filters by group', () => {
    expect(inScope({ groupId: null }, 'personal')).toBe(true);
    expect(inScope({ groupId: 'g1' }, 'personal')).toBe(false);
    expect(inScope({ groupId: 'g1' }, 'g1')).toBe(true);
    expect(inScope({ groupId: 'g2' }, 'all')).toBe(true);
  });

  it('targets the group of a group scope only', () => {
    expect(scopeTarget('g1')).toBe('g1');
    expect(scopeTarget('all')).toBeNull();
  });

  it('forgets a group that is gone', () => {
    expect(resolveScope('g1', ['g2'])).toBe('all');
    expect(resolveScope('g2', ['g2'])).toBe('g2');
    expect(resolveScope(null, [])).toBe('all');
  });
});
