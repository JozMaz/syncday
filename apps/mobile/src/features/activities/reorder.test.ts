import { describe, expect, it } from 'vitest';
import { moveByIndex } from './reorder';

const ids = ['a', 'b', 'c', 'd'];

describe('moveByIndex', () => {
  it('moves an entry upward', () => {
    expect(moveByIndex(ids, 2, 0)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('moves an entry downward, allowing for the lifted row', () => {
    expect(moveByIndex(ids, 0, 3)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('moves an entry to the very end', () => {
    expect(moveByIndex(ids, 0, 4)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('treats a move onto itself as no change', () => {
    expect(moveByIndex(ids, 1, 1)).toEqual(ids);
    expect(moveByIndex(ids, 1, 2)).toEqual(ids);
  });

  it('ignores an out-of-range source', () => {
    expect(moveByIndex(ids, 9, 0)).toEqual(ids);
    expect(moveByIndex(ids, -1, 0)).toEqual(ids);
  });

  it('never mutates the input', () => {
    const original = [...ids];
    moveByIndex(ids, 0, 3);
    expect(ids).toEqual(original);
  });

  it('keeps every id exactly once', () => {
    const moved = moveByIndex(ids, 3, 0);
    expect([...moved].sort()).toEqual([...ids].sort());
  });

  it('handles a single-item list', () => {
    expect(moveByIndex(['only'], 0, 1)).toEqual(['only']);
  });
});
